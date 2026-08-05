package com.auditmesh.collector.service;

import com.auditmesh.collector.dto.*;
import com.auditmesh.collector.entity.ApplicationInstanceEntity;
import com.auditmesh.collector.entity.AuditSpan;
import com.auditmesh.collector.entity.AuditTrace;
import com.auditmesh.collector.repository.ApplicationInstanceRepository;
import com.auditmesh.collector.repository.AuditSpanRepository;
import com.auditmesh.collector.repository.AuditTraceRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.persistence.criteria.Predicate;
import java.time.Instant;
import java.util.*;

@Service
public class AuditCollectorServiceImpl implements AuditCollectorService {

    private final AuditTraceRepository traceRepository;
    private final AuditSpanRepository spanRepository;
    private final ApplicationInstanceRepository instanceRepository;

    public AuditCollectorServiceImpl(AuditTraceRepository traceRepository,
                                     AuditSpanRepository spanRepository,
                                     ApplicationInstanceRepository instanceRepository) {
        this.traceRepository = traceRepository;
        this.spanRepository = spanRepository;
        this.instanceRepository = instanceRepository;
    }

    @Override
    @Transactional
    public void ingestBatch(List<AuditEventDto> events) {
        if (events == null || events.isEmpty()) {
            return;
        }

        Map<String, AuditTrace> traceMap = new HashMap<>();

        for (AuditEventDto dto : events) {
            if (dto.getTraceId() == null) continue;

            // Heartbeat update for application instances
            if (dto.getInstanceId() != null && dto.getApplicationName() != null) {
                instanceRepository.save(new ApplicationInstanceEntity(
                        dto.getInstanceId(),
                        dto.getApplicationName(),
                        dto.getEnvironment()
                ));
            }

            // Get or create AuditTrace root entity
            AuditTrace trace = traceMap.computeIfAbsent(dto.getTraceId(), id -> {
                return traceRepository.findById(id).orElseGet(() -> {
                    AuditTrace t = new AuditTrace();
                    t.setTraceId(id);
                    t.setApplicationName(dto.getApplicationName());
                    t.setInstanceId(dto.getInstanceId());
                    t.setEnvironment(dto.getEnvironment());
                    return t;
                });
            });

            // Update Root HTTP Trace details if HTTP event
            if ("HTTP_REQUEST".equalsIgnoreCase(dto.getEventType())) {
                trace.setHttpMethod(dto.getHttpMethod());
                trace.setUrl(dto.getUrl());
                trace.setClientIp(dto.getClientIp());
                trace.setStatusCode(dto.getStatusCode());
                trace.setDurationMs(dto.getDurationMs());
            }

            // Save root trace first to satisfy foreign key constraints for spans
            trace = traceRepository.save(trace);

            // Create AuditSpan
            if (dto.getSpanId() != null) {
                AuditSpan span = new AuditSpan();
                span.setSpanId(dto.getSpanId());
                span.setParentSpanId(dto.getParentSpanId());
                span.setTrace(trace);
                span.setEventType(dto.getEventType());
                span.setClassName(dto.getClassName());
                span.setMethodName(dto.getMethodName());
                span.setArgumentsJson(dto.getArgumentsJson());
                span.setResponseJson(dto.getResponseJson());
                span.setExceptionClass(dto.getExceptionClass());
                span.setExceptionMessage(dto.getExceptionMessage());
                span.setDurationMs(dto.getDurationMs());
                span.setDurationNanos(dto.getDurationNanos());

                spanRepository.save(span);
            }
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AuditTrace> searchTraces(SearchRequestDto request) {
        Pageable pageable = PageRequest.of(
                request.getPage(),
                request.getSize(),
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        Specification<AuditTrace> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (request.getApplicationName() != null && !request.getApplicationName().isEmpty()) {
                predicates.add(cb.equal(root.get("applicationName"), request.getApplicationName()));
            }
            if (request.getHttpMethod() != null && !request.getHttpMethod().isEmpty()) {
                predicates.add(cb.equal(root.get("httpMethod"), request.getHttpMethod().toUpperCase()));
            }
            if (request.getUrl() != null && !request.getUrl().isEmpty()) {
                predicates.add(cb.like(cb.lower(root.get("url")), "%" + request.getUrl().toLowerCase() + "%"));
            }
            if (request.getStatusCode() != null) {
                predicates.add(cb.equal(root.get("statusCode"), request.getStatusCode()));
            }
            if (request.getMinDurationMs() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("durationMs"), request.getMinDurationMs()));
            }
            if (request.getMaxDurationMs() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("durationMs"), request.getMaxDurationMs()));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return traceRepository.findAll(spec, pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public TraceTreeDto getTraceTree(String traceId) {
        AuditTrace trace = traceRepository.findById(traceId)
                .orElseThrow(() -> new RuntimeException("Trace not found: " + traceId));

        List<AuditSpan> spans = spanRepository.findByTrace_TraceId(traceId);

        TraceTreeDto tree = new TraceTreeDto();
        tree.setTraceId(trace.getTraceId());
        tree.setApplicationName(trace.getApplicationName());
        tree.setInstanceId(trace.getInstanceId());
        tree.setEnvironment(trace.getEnvironment());
        tree.setHttpMethod(trace.getHttpMethod());
        tree.setUrl(trace.getUrl());
        tree.setClientIp(trace.getClientIp());
        tree.setStatusCode(trace.getStatusCode());
        tree.setDurationMs(trace.getDurationMs());
        tree.setCreatedAt(trace.getCreatedAt() != null ? trace.getCreatedAt().toString() : null);

        Map<String, SpanNodeDto> nodeMap = new HashMap<>();
        List<SpanNodeDto> rootSpans = new ArrayList<>();

        for (AuditSpan span : spans) {
            SpanNodeDto node = new SpanNodeDto();
            node.setSpanId(span.getSpanId());
            node.setParentSpanId(span.getParentSpanId());
            node.setEventType(span.getEventType());
            node.setClassName(span.getClassName());
            node.setMethodName(span.getMethodName());
            node.setArgumentsJson(span.getArgumentsJson());
            node.setResponseJson(span.getResponseJson());
            node.setExceptionClass(span.getExceptionClass());
            node.setExceptionMessage(span.getExceptionMessage());
            node.setDurationMs(span.getDurationMs());
            node.setDurationNanos(span.getDurationNanos());
            node.setCreatedAt(span.getCreatedAt() != null ? span.getCreatedAt().toString() : null);

            nodeMap.put(span.getSpanId(), node);
        }

        for (SpanNodeDto node : nodeMap.values()) {
            if (node.getParentSpanId() == null || !nodeMap.containsKey(node.getParentSpanId())) {
                rootSpans.add(node);
            } else {
                SpanNodeDto parent = nodeMap.get(node.getParentSpanId());
                parent.getChildren().add(node);
            }
        }

        tree.setRootSpans(rootSpans);
        return tree;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ApplicationInstanceEntity> getActiveInstances() {
        return instanceRepository.findAll();
    }
}
