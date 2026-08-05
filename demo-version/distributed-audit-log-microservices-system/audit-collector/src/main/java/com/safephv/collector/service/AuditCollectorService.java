package com.safephv.collector.service;

import com.safephv.collector.dto.AuditEventDto;
import com.safephv.collector.dto.SearchRequestDto;
import com.safephv.collector.dto.TraceTreeDto;
import com.safephv.collector.entity.ApplicationInstanceEntity;
import com.safephv.collector.entity.AuditTrace;
import org.springframework.data.domain.Page;

import java.util.List;

public interface AuditCollectorService {
    void ingestBatch(List<AuditEventDto> events);
    Page<AuditTrace> searchTraces(SearchRequestDto searchRequest);
    TraceTreeDto getTraceTree(String traceId);
    List<ApplicationInstanceEntity> getAllApplicationInstances();
}
