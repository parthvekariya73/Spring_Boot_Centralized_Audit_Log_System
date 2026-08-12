package com.auditmesh.collector.controller;

import com.auditmesh.collector.dto.*;
import com.auditmesh.collector.entity.ApplicationInstanceEntity;
import com.auditmesh.collector.service.AnalyticsService;
import com.auditmesh.collector.service.AuditCollectorService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * AuditMesh v2 — Audit Query & Analytics Controller.
 *
 * <p>Provides all read-only endpoints consumed by the AuditMesh Dashboard v2:
 * <ul>
 *   <li>Trace search with multi-criteria filtering and pagination</li>
 *   <li>Trace waterfall tree (hierarchical span view)</li>
 *   <li>Analytics: summary KPIs, error rate timeline, top endpoints, histogram</li>
 *   <li>Data cleanup (delete by app/date range)</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/v2/audit")
@RequiredArgsConstructor
@Tag(name = "Audit Query & Analytics", description = "Search traces, view waterfall trees, and analytics")
public class AuditQueryController {

    private final AuditCollectorService collectorService;
    private final AnalyticsService analyticsService;

    // ── Search ────────────────────────────────────────────────────────────────

    /**
     * POST /api/v2/audit/search
     * Multi-criteria paginated search with date range, status code, duration filters.
     */
    @PostMapping("/search")
    @Operation(summary = "Search audit traces",
               description = "Multi-criteria paginated search with date range, status code, duration filters")
    public ResponseEntity<Page<TraceTreeDto>> searchTraces(@RequestBody SearchRequestDto request) {
        return ResponseEntity.ok(collectorService.searchTraces(request));
    }

    /**
     * GET /api/v2/audit/trace/{traceId}
     * Returns the full hierarchical call tree for a trace ID.
     */
    @GetMapping("/trace/{traceId}")
    @Operation(summary = "Get full waterfall trace tree",
               description = "Returns the complete hierarchical call tree for a trace ID")
    public ResponseEntity<TraceTreeDto> getTraceTree(
            @PathVariable @Parameter(description = "Trace ID") String traceId) {
        return ResponseEntity.ok(collectorService.getTraceTree(traceId));
    }

    // ── Cleanup ───────────────────────────────────────────────────────────────

    /**
     * DELETE /api/v2/audit/cleanup
     * Delete audit traces for a specific application/instance.
     */
    @DeleteMapping("/cleanup")
    @Operation(summary = "Delete audit traces",
               description = "Permanently deletes all traces for the specified application and instance")
    public ResponseEntity<Map<String, Object>> deleteTraces(
            @RequestParam String applicationName,
            @RequestParam String instanceId) {
        collectorService.deleteByApplicationAndInstance(applicationName, instanceId);
        return ResponseEntity.ok(Map.of(
                "status", "deleted",
                "applicationName", applicationName,
                "instanceId", instanceId
        ));
    }

    // ── Analytics — Summary ───────────────────────────────────────────────────

    /**
     * GET /api/v2/audit/analytics/summary
     * Dashboard KPIs: total requests, errors, avg response time, active instances, top slow endpoints.
     */
    @GetMapping("/analytics/summary")
    @Operation(summary = "Dashboard analytics summary",
               description = "KPIs: total requests, errors, avg response time, active instances, top slow endpoints")
    public ResponseEntity<AnalyticsSummaryDto> getAnalyticsSummary(
            @RequestParam(required = false)
            @Parameter(description = "Filter by application name (optional)") String applicationName) {
        return ResponseEntity.ok(analyticsService.getSummary(applicationName));
    }

    // ── Analytics — Error Rate Timeline ──────────────────────────────────────

    /**
     * GET /api/v2/audit/analytics/error-rate
     * Hourly request count + error count for the last N hours.
     */
    @GetMapping("/analytics/error-rate")
    @Operation(summary = "Hourly error rate timeline",
               description = "Returns request count and error count per hour bucket")
    public ResponseEntity<List<HourlyStatDto>> getErrorRate(
            @RequestParam(defaultValue = "24")
            @Parameter(description = "Number of hours to look back (max 168 = 7 days)") int hours) {
        return ResponseEntity.ok(analyticsService.getHourlyErrorRate(hours));
    }

    // ── Analytics — Top Endpoints ─────────────────────────────────────────────

    /**
     * GET /api/v2/audit/analytics/top-endpoints
     * Top N slowest or most-called endpoints, sorted by the given metric.
     */
    @GetMapping("/analytics/top-endpoints")
    @Operation(summary = "Top N endpoints",
               description = "Returns endpoints ranked by 'slowest' (avg duration) or 'busiest' (request volume)")
    public ResponseEntity<List<EndpointStatDto>> getTopEndpoints(
            @RequestParam(defaultValue = "10")
            @Parameter(description = "Number of endpoints to return") int limit,
            @RequestParam(defaultValue = "slowest")
            @Parameter(description = "Sort metric: 'slowest' or 'busiest'") String sortBy) {
        List<EndpointStatDto> result = "busiest".equalsIgnoreCase(sortBy)
                ? analyticsService.getTopEndpointsByVolume(limit)
                : analyticsService.getTopSlowEndpoints(limit);
        return ResponseEntity.ok(result);
    }

    // ── Analytics — Response Time Histogram ───────────────────────────────────

    /**
     * GET /api/v2/audit/analytics/response-time-histogram
     * Latency distribution: [0-10ms], [10-50ms], [50-100ms], [100-500ms], [500ms-1s], [1s+]
     */
    @GetMapping("/analytics/response-time-histogram")
    @Operation(summary = "Response time histogram",
               description = "Latency distribution bucketed into ranges: 0-10ms, 10-50ms, 50-100ms, 100-500ms, 500ms-1s, 1s+")
    public ResponseEntity<Map<String, Long>> getResponseTimeHistogram(
            @RequestParam(required = false)
            @Parameter(description = "Filter by application name (optional)") String applicationName) {
        return ResponseEntity.ok(analyticsService.getResponseTimeHistogram(applicationName));
    }

    // ── Legacy compatibility endpoints ────────────────────────────────────────

    /** Backward-compat: GET /api/v2/audit/analytics/hourly-stats → same as /error-rate?hours=24 */
    @GetMapping("/analytics/hourly-stats")
    @Operation(summary = "Hourly stats (legacy alias)", description = "Alias for /analytics/error-rate?hours=24")
    public ResponseEntity<List<HourlyStatDto>> getHourlyStats() {
        return ResponseEntity.ok(analyticsService.getHourlyErrorRate(24));
    }

    /** Backward-compat: GET /api/v2/audit/analytics/top-slow-endpoints */
    @GetMapping("/analytics/top-slow-endpoints")
    @Operation(summary = "Top slow endpoints (legacy alias)", description = "Alias for /analytics/top-endpoints?sortBy=slowest")
    public ResponseEntity<List<EndpointStatDto>> getTopSlowEndpoints(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(analyticsService.getTopSlowEndpoints(limit));
    }

    /** GET /api/v2/audit/instances — legacy endpoint, prefer /api/v2/instances */
    @GetMapping("/instances")
    @Operation(summary = "List all microservice instances (legacy)", description = "Prefer /api/v2/instances")
    public ResponseEntity<List<ApplicationInstanceEntity>> getInstances() {
        return ResponseEntity.ok(collectorService.getActiveInstances());
    }
}
