package com.safephv.collector.service;

import com.safephv.collector.dto.*;
import com.safephv.collector.entity.ApplicationInstanceEntity;
import com.safephv.collector.entity.AuditSpan;
import com.safephv.collector.entity.AuditTrace;
import com.safephv.collector.repository.ApplicationInstanceRepository;
import com.safephv.collector.repository.AuditSpanRepository;
import com.safephv.collector.repository.AuditTraceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.persistence.criteria.Predicate;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AuditCollectorServiceImpl implements AuditCollectorService {

    private final AuditTraceRepository traceRepository;
    private final AuditSpanRepository spanRepository;
    private final ApplicationInstanceRepository instanceRepository;

    @Autowired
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
        if (events == null || events.isEmpty()) return;

        Map<String, AuditTrace> traceMap = new HashMap<>();

        for (AuditEventDto dto : events) {
            // Heartbeat application instance
            if (dto.getInstanceId() != null && dto.getApplicationName() != null) {
                ApplicationInstanceEntity instance = instanceRepository.findById(dto.getInstanceId())
                        .orElseGet(() -> new ApplicationInstanceEntity(dto.getInstanceId(), dto.getApplicationName(), dto.getEnvironment()));
                instance.setLastHeartbeat(Instant.now());
                instanceRepository.save(instance);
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
    public Page<AuditTrace> searchTraces(SearchRequestDto req) {
        Specification<AuditTrace> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (req.getApplicationName() != null && !req.getApplicationName().trim().isEmpty()) {
                predicates.add(cb.equal(root.get("applicationName"), req.getApplicationName().trim()));
            }
            if (req.getInstanceId() != null && !req.getInstanceId().trim().isEmpty()) {
                predicates.add(cb.equal(root.get("instanceId"), req.getInstanceId().trim()));
            }
            if (req.getHttpMethod() != null && !req.getHttpMethod().trim().isEmpty()) {
                predicates.add(cb.equal(cb.upper(root.get("httpMethod")), req.getHttpMethod().trim().toUpperCase()));
            }
            if (req.getUrl() != null && !req.getUrl().trim().isEmpty()) {
                predicates.add(cb.like(cb.lower(root.get("url")), "%" + req.getUrl().trim().toLowerCase() + "%"));
            }
            if (req.getStatusCode() != null) {
                predicates.add(cb.equal(root.get("statusCode"), req.getStatusCode()));
            }
            if (req.getMinDurationMs() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("durationMs"), req.getMinDurationMs()));
            }
            if (req.getMaxDurationMs() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("durationMs"), req.getMaxDurationMs()));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        PageRequest pageable = PageRequest.of(req.getPageNum(), req.getPageSize(), Sort.by(Sort.Direction.DESC, "createdAt"));
        return traceRepository.findAll(spec, pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public TraceTreeDto getTraceTree(String traceId) {
        AuditTrace trace = traceRepository.findById(traceId).orElse(null);
        if (trace == null) return null;

        TraceTreeDto dto = new TraceTreeDto();
        dto.setTraceId(trace.getTraceId());
        dto.setApplicationName(trace.getApplicationName());
        dto.setInstanceId(trace.getInstanceId());
        dto.setEnvironment(trace.getEnvironment());
        dto.setHttpMethod(trace.getHttpMethod());
        dto.setUrl(trace.getUrl());
        dto.setClientIp(trace.getClientIp());
        dto.setStatusCode(trace.getStatusCode());
        dto.setDurationMs(trace.getDurationMs());
        dto.setCreatedAt(trace.getCreatedAt() != null ? trace.getCreatedAt().toString() : null);

        List<AuditSpan> spans = spanRepository.findByTrace_TraceId(traceId);
        dto.setRootSpans(buildSpanTree(spans));

        return dto;
    }

    private List<SpanNodeDto> buildSpanTree(List<AuditSpan> spans) {
        if (spans == null || spans.isEmpty()) return Collections.emptyList();

        Map<String, SpanNodeDto> nodeMap = new HashMap<>();
        List<SpanNodeDto> rootNodes = new ArrayList<>();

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
                rootNodes.add(node);
            } else {
                SpanNodeDto parentNode = nodeMap.get(node.getParentSpanId());
                parentNode.getChildren().add(node);
            }
        }

        return rootNodes;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ApplicationInstanceEntity> getAllApplicationInstances() {
        return instanceRepository.findAll();
    }
}
