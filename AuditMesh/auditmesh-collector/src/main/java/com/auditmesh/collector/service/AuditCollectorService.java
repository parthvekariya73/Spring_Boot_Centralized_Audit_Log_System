package com.auditmesh.collector.service;

import com.auditmesh.collector.dto.*;
import com.auditmesh.collector.entity.ApplicationInstanceEntity;
import org.springframework.data.domain.Page;

import java.util.List;

/**
 * AuditMesh v2 — Core collector service interface.
 */
public interface AuditCollectorService {

    /** Bulk ingest a batch of audit events from a microservice. */
    void ingestBatch(List<AuditEventDto> events);

    /** Search traces with advanced filters. */
    Page<TraceTreeDto> searchTraces(SearchRequestDto request);

    /** Fetch a full waterfall call tree for a trace ID. */
    TraceTreeDto getTraceTree(String traceId);

    /** List all application instances. */
    List<ApplicationInstanceEntity> getActiveInstances();

    /** Register/update a microservice instance heartbeat. */
    void processHeartbeat(AuditEventDto event);

    /** Analytics: dashboard summary KPIs. */
    AnalyticsSummaryDto getAnalyticsSummary(String applicationName);

    /** Analytics: hourly error rate (last 24h). */
    List<HourlyStatDto> getHourlyStats();

    /** Analytics: top N slowest endpoints. */
    List<EndpointStatDto> getTopSlowEndpoints(int limit);

    /** Delete all audit traces for a specific application instance. */
    void deleteByApplicationAndInstance(String applicationName, String instanceId);
}
