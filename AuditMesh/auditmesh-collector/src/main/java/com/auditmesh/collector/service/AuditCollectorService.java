package com.auditmesh.collector.service;

import com.auditmesh.collector.dto.*;
import com.auditmesh.collector.entity.ApplicationInstanceEntity;
import com.auditmesh.collector.entity.AuditTrace;
import org.springframework.data.domain.Page;

import java.util.List;

public interface AuditCollectorService {
    void ingestBatch(List<AuditEventDto> events);
    Page<AuditTrace> searchTraces(SearchRequestDto request);
    TraceTreeDto getTraceTree(String traceId);
    List<ApplicationInstanceEntity> getActiveInstances();
}
