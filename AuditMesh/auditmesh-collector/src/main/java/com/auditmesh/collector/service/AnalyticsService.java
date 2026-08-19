package com.auditmesh.collector.service;

import com.auditmesh.collector.dto.AnalyticsSummaryDto;
import com.auditmesh.collector.dto.EndpointStatDto;
import com.auditmesh.collector.dto.HourlyStatDto;
import com.auditmesh.collector.repository.ApplicationInstanceRepository;
import com.auditmesh.collector.repository.AuditTraceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/**
 * AuditMesh v2 — Dedicated Analytics Service.
 *
 * <p>Extracts all analytics computation out of {@link AuditCollectorServiceImpl}
 * into a focused service. All queries use PostgreSQL native aggregate functions
 * (server-side computation) — no in-memory aggregation.
 *
 * <p>Endpoints powered by this service:
 * <ul>
 *   <li>GET /api/v2/audit/analytics/summary</li>
 *   <li>GET /api/v2/audit/analytics/error-rate</li>
 *   <li>GET /api/v2/audit/analytics/top-endpoints</li>
 *   <li>GET /api/v2/audit/analytics/response-time-histogram</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final AuditTraceRepository traceRepository;
    private final ApplicationInstanceRepository instanceRepository;

    // ─────────────────────────────────────────────────────────────────────────
    // SUMMARY STATS
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Returns a global or per-application summary.
     *
     * @param applicationName filter by app name, or {@code null} for all apps
     */
    @Transactional(readOnly = true)
    public AnalyticsSummaryDto getSummary(String applicationName) {
        long total  = (applicationName != null && !applicationName.isBlank())
                ? traceRepository.countByApplicationName(applicationName)
                : traceRepository.count();

        long errors = (applicationName != null && !applicationName.isBlank())
                ? traceRepository.countErrorsByApplicationName(applicationName)
                : traceRepository.countAllErrors();

        Double avgMs = (applicationName != null && !applicationName.isBlank())
                ? traceRepository.averageDurationMsByApp(applicationName)
                : traceRepository.averageDurationMs();

        long activeInstances = instanceRepository.countByStatusAndDeletedAtIsNull("ACTIVE");
        long totalInstances  = instanceRepository.countByDeletedAtIsNull();
        double errorRate     = total > 0 ? (errors * 100.0 / total) : 0.0;

        List<EndpointStatDto> topSlow = getTopSlowEndpoints(5);

        return new AnalyticsSummaryDto(total, errors, errorRate, avgMs != null ? avgMs : 0.0,
                activeInstances, totalInstances, topSlow, Collections.emptyMap());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // ERROR RATE — Time Series (last 24h, hourly buckets)
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Returns hourly request + error counts for the last 24 hours.
     * Used by the Analytics page error-rate chart.
     */
    @Transactional(readOnly = true)
    public List<HourlyStatDto> getHourlyErrorRate() {
        Instant since = Instant.now().minus(24, ChronoUnit.HOURS);
        List<Object[]> rows = traceRepository.findHourlyStats(since);
        return rows.stream().map(row -> {
            String hour  = row[0].toString();
            long   total = ((Number) row[1]).longValue();
            long   errs  = ((Number) row[2]).longValue();
            double rate  = total > 0 ? errs * 100.0 / total : 0.0;
            return new HourlyStatDto(hour, total, errs, rate);
        }).collect(Collectors.toList());
    }

    /**
     * Returns hourly stats for a custom time range (in hours back from now).
     *
     * @param hoursBack number of hours to look back (max 168 = 7 days)
     */
    @Transactional(readOnly = true)
    public List<HourlyStatDto> getHourlyErrorRate(int hoursBack) {
        int clampedHours = Math.min(hoursBack, 168);
        Instant since = Instant.now().minus(clampedHours, ChronoUnit.HOURS);
        List<Object[]> rows = traceRepository.findHourlyStats(since);
        return rows.stream().map(row -> {
            String hour  = row[0].toString();
            long   total = ((Number) row[1]).longValue();
            long   errs  = ((Number) row[2]).longValue();
            double rate  = total > 0 ? errs * 100.0 / total : 0.0;
            return new HourlyStatDto(hour, total, errs, rate);
        }).collect(Collectors.toList());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // TOP ENDPOINTS
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Returns the top N slowest endpoints (by average duration).
     *
     * @param limit maximum number of results (default 10)
     */
    @Transactional(readOnly = true)
    public List<EndpointStatDto> getTopSlowEndpoints(int limit) {
        int clampedLimit = Math.max(1, Math.min(limit, 50));
        List<Object[]> rows = traceRepository.findTopSlowEndpoints(clampedLimit);
        return rows.stream().map(row -> new EndpointStatDto(
                (String) row[0],                      // httpMethod
                (String) row[1],                      // url
                ((Number) row[2]).longValue(),         // callCount
                ((Number) row[3]).doubleValue(),       // avgDurationMs
                ((Number) row[4]).longValue()          // errorCount
        )).collect(Collectors.toList());
    }

    /**
     * Returns the top N most-called endpoints (by request count).
     *
     * @param limit maximum number of results (default 10)
     */
    @Transactional(readOnly = true)
    public List<EndpointStatDto> getTopEndpointsByVolume(int limit) {
        int clampedLimit = Math.max(1, Math.min(limit, 50));
        List<Object[]> rows = traceRepository.findTopEndpointsByVolume(clampedLimit);
        return rows.stream().map(row -> new EndpointStatDto(
                (String) row[0],
                (String) row[1],
                ((Number) row[2]).longValue(),
                ((Number) row[3]).doubleValue(),
                ((Number) row[4]).longValue()
        )).collect(Collectors.toList());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // RESPONSE TIME HISTOGRAM
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Returns a latency distribution bucketed into ranges:
     * [0-10ms], [10-50ms], [50-100ms], [100-500ms], [500ms-1s], [1s+]
     *
     * @param applicationName optional filter, or null for all
     */
    @Transactional(readOnly = true)
    public java.util.Map<String, Long> getResponseTimeHistogram(String applicationName) {
        java.util.Map<String, Long> histogram = new java.util.LinkedHashMap<>();
        String[] bucketLabels = {"0-10ms", "10-50ms", "50-100ms", "100-500ms", "500ms-1s", "1s+"};
        long[][] ranges = {{0, 10}, {10, 50}, {50, 100}, {100, 500}, {500, 1000}, {1000, Long.MAX_VALUE}};

        for (int i = 0; i < ranges.length; i++) {
            long from = ranges[i][0];
            long to   = ranges[i][1];
            long count;
            if (applicationName != null && !applicationName.isBlank()) {
                count = (to == Long.MAX_VALUE)
                        ? traceRepository.countByApplicationNameAndDurationMsGreaterThanEqual(applicationName, from)
                        : traceRepository.countByApplicationNameAndDurationMsBetween(applicationName, from, to);
            } else {
                count = (to == Long.MAX_VALUE)
                        ? traceRepository.countByDurationMsGreaterThanEqual(from)
                        : traceRepository.countByDurationMsBetween(from, to);
            }
            histogram.put(bucketLabels[i], count);
        }
        return histogram;
    }
}
