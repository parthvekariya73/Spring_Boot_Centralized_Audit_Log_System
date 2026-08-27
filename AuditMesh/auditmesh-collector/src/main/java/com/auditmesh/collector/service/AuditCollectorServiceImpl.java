package com.auditmesh.collector.service;

import com.auditmesh.collector.dto.*;
import com.auditmesh.collector.entity.ApplicationInstanceEntity;
import com.auditmesh.collector.entity.AuditSpan;
import com.auditmesh.collector.entity.AuditTrace;
import com.auditmesh.collector.repository.ApplicationInstanceRepository;
import com.auditmesh.collector.repository.AuditSpanRepository;
import com.auditmesh.collector.repository.AuditTraceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * AuditMesh v2 — Core collector service implementation.
 *
 * <p>
 * Key performance improvements & production standards:
 * <ul>
 * <li>Bulk inserts via {@code saveAll()} — 1 round-trip per batch</li>
 * <li>Batch instance stat updates — zero N+1 database calls</li>
 * <li>Native SQL for analytics — server-side aggregation</li>
 * <li>Subquery specification to filter out traces from soft-deleted
 * instances</li>
 * <li>User tracking & span enrichment (userId, actionType, dbQueryCount,
 * etc.)</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditCollectorServiceImpl implements AuditCollectorService {

    private final AuditTraceRepository traceRepository;
    private final AuditSpanRepository spanRepository;
    private final ApplicationInstanceRepository instanceRepository;

    // ─────────────────────────────────────────────────────────────────────────
    // INGESTION
    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public void ingestBatch(List<AuditEventDto> events) {
        if (events == null || events.isEmpty()) {
            return;
        }

        // Separate heartbeats from data events
        List<AuditEventDto> dataEvents = new ArrayList<>();
        for (AuditEventDto dto : events) {
            if ("HEARTBEAT".equalsIgnoreCase(dto.getEventType())) {
                processHeartbeat(dto);
            } else {
                dataEvents.add(dto);
            }
        }

        if (dataEvents.isEmpty())
            return;

        // Group by traceId
        Map<String, List<AuditEventDto>> byTrace = dataEvents.stream()
                .filter(e -> e.getTraceId() != null)
                .collect(Collectors.groupingBy(AuditEventDto::getTraceId));

        List<AuditTrace> tracesToSave = new ArrayList<>();
        List<AuditSpan> spansToSave = new ArrayList<>();

        // Pre-load existing traces in bulk to avoid duplicate INSERT
        Set<String> existingTraceIds = new HashSet<>(traceRepository.findAllById(byTrace.keySet())
                .stream().map(AuditTrace::getTraceId).collect(Collectors.toSet()));

        for (Map.Entry<String, List<AuditEventDto>> entry : byTrace.entrySet()) {
            String traceId = entry.getKey();
            List<AuditEventDto> traceDtos = entry.getValue();

            AuditTrace trace = existingTraceIds.contains(traceId)
                    ? traceRepository.findById(traceId).orElse(new AuditTrace())
                    : new AuditTrace();

            trace.setTraceId(traceId);

            for (AuditEventDto dto : traceDtos) {
                // Update instance identity on first event
                if (trace.getApplicationName() == null) {
                    trace.setApplicationName(dto.getApplicationName());
                    trace.setApplicationVersion(dto.getApplicationVersion());
                    trace.setInstanceId(dto.getInstanceId());
                    trace.setEnvironment(dto.getEnvironment());
                    trace.setTags(dto.getTags());
                }

                // Fill user tracking fields if present
                if (dto.getUserId() != null && trace.getUserId() == null) {
                    trace.setUserId(dto.getUserId());
                }
                if (dto.getSessionId() != null && trace.getSessionId() == null) {
                    trace.setSessionId(dto.getSessionId());
                }
                if (dto.getCorrelationId() != null && trace.getCorrelationId() == null) {
                    trace.setCorrelationId(dto.getCorrelationId());
                }
                if (dto.getActionType() != null && trace.getActionType() == null) {
                    trace.setActionType(dto.getActionType());
                }
                if (dto.getResourceType() != null && trace.getResourceType() == null) {
                    trace.setResourceType(dto.getResourceType());
                }

                // Fill HTTP fields from HTTP_REQUEST event
                if ("HTTP_REQUEST".equalsIgnoreCase(dto.getEventType())) {
                    trace.setHttpMethod(dto.getHttpMethod());
                    trace.setUrl(dto.getUrl());
                    trace.setClientIp(dto.getClientIp());
                    trace.setUserAgent(dto.getUserAgent());
                    trace.setReferer(dto.getReferer());
                    trace.setStatusCode(dto.getStatusCode());
                    trace.setDurationMs(dto.getDurationMs());
                    trace.setRequestBody(dto.getRequestBody());
                    trace.setResponseBody(dto.getResponseBody());

                    // Track error state
                    if (dto.getStatusCode() != null && dto.getStatusCode() >= 400) {
                        trace.setError(true);
                        trace.setErrorCount((trace.getErrorCount() == null ? 0 : trace.getErrorCount()) + 1);
                    }
                }

                // Create span record
                if (dto.getSpanId() != null) {
                    AuditSpan span = new AuditSpan();
                    span.setSpanId(dto.getSpanId());
                    span.setParentSpanId(dto.getParentSpanId());
                    span.setTrace(trace);
                    span.setEventType(dto.getEventType());
                    span.setFunctionType(dto.getFunctionType());
                    span.setBusinessRequestType(dto.getBusinessRequestType());
                    span.setClassName(dto.getClassName());
                    span.setPackagePath(dto.getPackagePath());
                    span.setMethodName(dto.getMethodName());
                    span.setReturnType(dto.getReturnType());
                    span.setArgumentsJson(dto.getArgumentsJson());
                    span.setResponseJson(dto.getResponseJson());
                    span.setExceptionClass(dto.getExceptionClass());
                    span.setExceptionMessage(dto.getExceptionMessage());
                    span.setExceptionStackTrace(dto.getExceptionStackTrace());
                    span.setDurationMs(dto.getDurationMs());
                    span.setDurationNanos(dto.getDurationNanos());

                    // Span enrichment (v2.1)
                    span.setDbQueryCount(dto.getDbQueryCount());
                    span.setCacheHit(dto.getCacheHit());
                    if (dto.getErrorType() != null) {
                        span.setErrorType(dto.getErrorType());
                    } else if (dto.getExceptionClass() != null) {
                        String exc = dto.getExceptionClass();
                        span.setErrorType(exc.contains(".") ? exc.substring(exc.lastIndexOf('.') + 1) : exc);
                    }

                    if (dto.getTimestamp() != null) {
                        span.setCreatedAt(dto.getTimestamp());
                    }
                    spansToSave.add(span);
                }
            }
            tracesToSave.add(trace);
        }

        // Bulk save — ONE round trip per batch
        traceRepository.saveAll(tracesToSave);
        spanRepository.saveAll(spansToSave);

        // Update instance stats in bulk (zero N+1)
        updateInstanceStatsBulk(dataEvents);

        log.debug("AuditMesh ingested batch: {} traces, {} spans", tracesToSave.size(), spansToSave.size());
    }

    @Override
    @Transactional
    public void processHeartbeat(AuditEventDto event) {
        if (event.getInstanceId() == null || event.getApplicationName() == null)
            return;

        ApplicationInstanceEntity instance = instanceRepository.findById(event.getInstanceId())
                .orElseGet(() -> new ApplicationInstanceEntity(
                        event.getInstanceId(),
                        event.getApplicationName(),
                        event.getApplicationVersion(),
                        event.getEnvironment()));
        instance.setApplicationVersion(event.getApplicationVersion());
        instance.setLastHeartbeat(Instant.now());
        instance.markActive(); // Reactivates instance if previously deleted
        instanceRepository.save(instance);
    }

    /**
     * Optimized batch instance stat update — avoids N+1 database queries.
     */
    private void updateInstanceStatsBulk(List<AuditEventDto> events) {
        List<AuditEventDto> httpEvents = events.stream()
                .filter(e -> e.getInstanceId() != null && e.getApplicationName() != null
                        && "HTTP_REQUEST".equalsIgnoreCase(e.getEventType()))
                .toList();

        if (httpEvents.isEmpty())
            return;

        Set<String> instanceIds = httpEvents.stream()
                .map(AuditEventDto::getInstanceId)
                .collect(Collectors.toSet());

        Map<String, ApplicationInstanceEntity> existingMap = instanceRepository.findAllById(instanceIds).stream()
                .collect(Collectors.toMap(ApplicationInstanceEntity::getInstanceId, Function.identity()));

        Instant now = Instant.now();
        for (AuditEventDto e : httpEvents) {
            ApplicationInstanceEntity inst = existingMap.computeIfAbsent(e.getInstanceId(),
                    id -> new ApplicationInstanceEntity(
                            id,
                            e.getApplicationName(),
                            e.getApplicationVersion() != null ? e.getApplicationVersion() : "1.0.0",
                            e.getEnvironment() != null ? e.getEnvironment() : "dev"));
            inst.setApplicationName(e.getApplicationName());
            if (e.getApplicationVersion() != null)
                inst.setApplicationVersion(e.getApplicationVersion());
            if (e.getEnvironment() != null)
                inst.setEnvironment(e.getEnvironment());
            inst.setLastHeartbeat(now);
            inst.markActive();
            inst.setRequestCount((inst.getRequestCount() == null ? 0L : inst.getRequestCount()) + 1);
            if (e.getStatusCode() != null && e.getStatusCode() >= 400) {
                inst.setErrorCount((inst.getErrorCount() == null ? 0L : inst.getErrorCount()) + 1);
            }
        }

        instanceRepository.saveAll(existingMap.values());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SEARCH
    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public Page<TraceTreeDto> searchTraces(SearchRequestDto request) {
        Sort.Direction direction = "ASC".equalsIgnoreCase(request.getSortDir())
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(
                request.getPage(),
                request.getSize(),
                Sort.by(direction, request.getSortBy()));

        Specification<AuditTrace> spec = buildSearchSpec(request);
        Page<AuditTrace> tracePage = traceRepository.findAll(spec, pageable);

        List<TraceTreeDto> dtos = tracePage.getContent().stream()
                .map(this::toTraceTreeDto)
                .collect(Collectors.toList());

        return new PageImpl<>(dtos, pageable, tracePage.getTotalElements());
    }

    private Specification<AuditTrace> buildSearchSpec(SearchRequestDto req) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // WHERE clause: Exclude traces belonging to soft-deleted instances
            Subquery<String> deletedInstancesSubquery = query.subquery(String.class);
            Root<ApplicationInstanceEntity> instanceRoot = deletedInstancesSubquery
                    .from(ApplicationInstanceEntity.class);
            deletedInstancesSubquery.select(instanceRoot.get("instanceId"))
                    .where(cb.or(
                            cb.isNotNull(instanceRoot.get("deletedAt")),
                            cb.equal(cb.upper(instanceRoot.get("status")), "DELETED"),
                            cb.equal(instanceRoot.get("statusCode"), 9)));
            predicates.add(cb.not(root.get("instanceId").in(deletedInstancesSubquery)));

            if (notBlank(req.getTraceId()))
                predicates
                        .add(cb.like(cb.lower(root.get("traceId")), "%" + req.getTraceId().trim().toLowerCase() + "%"));
            if (notBlank(req.getApplicationName()))
                predicates.add(cb.like(cb.lower(root.get("applicationName")),
                        "%" + req.getApplicationName().trim().toLowerCase() + "%"));
            if (notBlank(req.getInstanceId()))
                predicates.add(cb.like(cb.lower(root.get("instanceId")),
                        "%" + req.getInstanceId().trim().toLowerCase() + "%"));
            if (notBlank(req.getEnvironment()))
                predicates.add(cb.equal(cb.lower(root.get("environment")), req.getEnvironment().trim().toLowerCase()));
            if (notBlank(req.getHttpMethod()))
                predicates.add(cb.equal(root.get("httpMethod"), req.getHttpMethod().trim().toUpperCase()));
            if (notBlank(req.getUrl()))
                predicates.add(cb.like(cb.lower(root.get("url")), "%" + req.getUrl().trim().toLowerCase() + "%"));
            if (notBlank(req.getUserId()))
                predicates.add(cb.like(cb.lower(root.get("userId")), "%" + req.getUserId().trim().toLowerCase() + "%"));
            if (notBlank(req.getActionType()))
                predicates.add(cb.equal(cb.upper(root.get("actionType")), req.getActionType().trim().toUpperCase()));
            if (notBlank(req.getCorrelationId()))
                predicates.add(cb.like(cb.lower(root.get("correlationId")),
                        "%" + req.getCorrelationId().trim().toLowerCase() + "%"));
            if (notBlank(req.getResourceType()))
                predicates.add(cb.like(cb.lower(root.get("resourceType")),
                        "%" + req.getResourceType().trim().toLowerCase() + "%"));
            if (req.getIsError() != null)
                predicates.add(cb.equal(root.get("isError"), req.getIsError()));
            if (req.getStatusCode() != null)
                predicates.add(cb.equal(root.get("statusCode"), req.getStatusCode()));
            if (req.getEffectiveStatusCodeMin() != null)
                predicates.add(cb.greaterThanOrEqualTo(root.get("statusCode"), req.getEffectiveStatusCodeMin()));
            if (req.getEffectiveStatusCodeMax() != null)
                predicates.add(cb.lessThanOrEqualTo(root.get("statusCode"), req.getEffectiveStatusCodeMax()));
            if (req.getEffectiveMinDurationMs() != null)
                predicates.add(cb.greaterThanOrEqualTo(root.get("durationMs"), req.getEffectiveMinDurationMs()));
            if (req.getEffectiveMaxDurationMs() != null)
                predicates.add(cb.lessThanOrEqualTo(root.get("durationMs"), req.getEffectiveMaxDurationMs()));
            if (req.getEffectiveFromDate() != null)
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), req.getEffectiveFromDate()));
            if (req.getEffectiveToDate() != null)
                predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), req.getEffectiveToDate()));

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    // ─────────────────────────────────────────────────────────────────────────
    // TRACE TREE
    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public TraceTreeDto getTraceTree(String traceId) {
        AuditTrace trace = traceRepository.findById(traceId)
                .orElseThrow(() -> new RuntimeException("Trace not found: " + traceId));
        TraceTreeDto dto = toTraceTreeDto(trace);

        List<AuditSpan> spans = spanRepository.findByTrace_TraceId(traceId);
        Map<String, SpanNodeDto> nodeMap = new LinkedHashMap<>();
        List<SpanNodeDto> rootSpans = new ArrayList<>();

        for (AuditSpan span : spans) {
            SpanNodeDto node = toSpanNodeDto(span);
            nodeMap.put(span.getSpanId(), node);
        }

        for (SpanNodeDto node : nodeMap.values()) {
            if (node.getParentSpanId() == null || !nodeMap.containsKey(node.getParentSpanId())) {
                rootSpans.add(node);
            } else {
                nodeMap.get(node.getParentSpanId()).getChildren().add(node);
            }
        }

        dto.setRootSpans(rootSpans);
        return dto;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // INSTANCES
    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public List<ApplicationInstanceEntity> getActiveInstances() {
        return instanceRepository.findAll((root, query, cb) -> cb.and(
                cb.isNull(root.get("deletedAt")),
                cb.notEqual(cb.upper(root.get("status")), "DELETED")));
    }

    /** Mark instances offline if no heartbeat in last 2 minutes. */
    @Scheduled(fixedDelay = 60_000)
    @Transactional
    public void markStaleInstances() {
        Instant twoMinutesAgo = Instant.now().minus(2, ChronoUnit.MINUTES);
        int count = instanceRepository.markStaleInstancesOffline(twoMinutesAgo);
        if (count > 0) {
            log.info("AuditMesh: marked {} stale instance(s) as OFFLINE", count);
        }
    }

    @Override
    @Transactional
    public void deleteByApplicationAndInstance(String applicationName, String instanceId) {
        traceRepository.deleteByApplicationNameAndInstanceId(applicationName, instanceId);
        log.info("AuditMesh: deleted audit traces for app={} instance={}", applicationName, instanceId);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // ANALYTICS
    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public AnalyticsSummaryDto getAnalyticsSummary(String applicationName) {
        long total = applicationName != null
                ? traceRepository.countByApplicationName(applicationName)
                : traceRepository.count();
        long errors = applicationName != null
                ? traceRepository.countErrorsByApplicationName(applicationName)
                : traceRepository.countAllErrors();
        Double avgMs = applicationName != null
                ? traceRepository.averageDurationMsByApp(applicationName)
                : traceRepository.averageDurationMs();
        long activeInstances = instanceRepository.findByStatus("ACTIVE").size();
        long totalInstances = instanceRepository.count();
        double errorRate = total > 0 ? (errors * 100.0 / total) : 0.0;

        List<EndpointStatDto> topSlow = getTopSlowEndpoints(5);

        return new AnalyticsSummaryDto(total, errors, errorRate, avgMs,
                activeInstances, totalInstances, topSlow, Collections.emptyMap());
    }

    @Override
    @Transactional(readOnly = true)
    public List<HourlyStatDto> getHourlyStats() {
        Instant since = Instant.now().minus(24, ChronoUnit.HOURS);
        List<Object[]> rows = traceRepository.findHourlyStats(since);
        return rows.stream().map(row -> {
            String hour = row[0].toString();
            long total = ((Number) row[1]).longValue();
            long errs = ((Number) row[2]).longValue();
            double rate = total > 0 ? errs * 100.0 / total : 0.0;
            return new HourlyStatDto(hour, total, errs, rate);
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<EndpointStatDto> getTopSlowEndpoints(int limit) {
        List<Object[]> rows = traceRepository.findTopSlowEndpoints(limit);
        return rows.stream().map(row -> new EndpointStatDto(
                (String) row[0],
                (String) row[1],
                ((Number) row[2]).longValue(),
                ((Number) row[3]).doubleValue(),
                ((Number) row[4]).longValue())).collect(Collectors.toList());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // MAPPERS
    // ─────────────────────────────────────────────────────────────────────────

    private TraceTreeDto toTraceTreeDto(AuditTrace trace) {
        TraceTreeDto dto = new TraceTreeDto();
        dto.setTraceId(trace.getTraceId());
        dto.setApplicationName(trace.getApplicationName());
        dto.setApplicationVersion(trace.getApplicationVersion());
        dto.setInstanceId(trace.getInstanceId());
        dto.setEnvironment(trace.getEnvironment());
        dto.setHttpMethod(trace.getHttpMethod());
        dto.setUrl(trace.getUrl());
        dto.setClientIp(trace.getClientIp());
        dto.setUserAgent(trace.getUserAgent());
        dto.setStatusCode(trace.getStatusCode());
        dto.setDurationMs(trace.getDurationMs());
        dto.setCreatedAt(trace.getCreatedAt() != null ? trace.getCreatedAt().toString() : null);
        dto.setRequestBody(trace.getRequestBody());
        dto.setResponseBody(trace.getResponseBody());
        dto.setUserId(trace.getUserId());
        dto.setSessionId(trace.getSessionId());
        dto.setCorrelationId(trace.getCorrelationId());
        dto.setActionType(trace.getActionType());
        dto.setResourceType(trace.getResourceType());
        dto.setIsError(trace.isError());
        return dto;
    }

    private SpanNodeDto toSpanNodeDto(AuditSpan span) {
        SpanNodeDto node = new SpanNodeDto();
        node.setSpanId(span.getSpanId());
        node.setParentSpanId(span.getParentSpanId());
        node.setEventType(span.getEventType());
        node.setFunctionType(span.getFunctionType());
        node.setBusinessRequestType(span.getBusinessRequestType());
        node.setClassName(span.getClassName());
        node.setPackagePath(span.getPackagePath());
        node.setMethodName(span.getMethodName());
        node.setReturnType(span.getReturnType());
        node.setArgumentsJson(span.getArgumentsJson());
        node.setResponseJson(span.getResponseJson());
        node.setExceptionClass(span.getExceptionClass());
        node.setExceptionMessage(span.getExceptionMessage());
        node.setExceptionStackTrace(span.getExceptionStackTrace());
        node.setDurationMs(span.getDurationMs());
        node.setDurationNanos(span.getDurationNanos());
        node.setDbQueryCount(span.getDbQueryCount());
        node.setCacheHit(span.getCacheHit());
        node.setErrorType(span.getErrorType());
        node.setCreatedAt(span.getCreatedAt() != null ? span.getCreatedAt().toString() : null);
        return node;
    }

    private boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }
}
