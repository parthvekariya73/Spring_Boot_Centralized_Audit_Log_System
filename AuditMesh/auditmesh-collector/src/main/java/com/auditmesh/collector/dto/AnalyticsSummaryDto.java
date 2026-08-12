package com.auditmesh.collector.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

/**
 * AuditMesh v2 — Analytics summary DTO for dashboard KPIs.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AnalyticsSummaryDto {
    private long   totalRequests;
    private long   totalErrors;
    private double errorRatePct;
    private Double avgResponseMs;
    private long   activeInstances;
    private long   totalInstances;
    private List<EndpointStatDto> topSlowEndpoints;
    private Map<String, Long> statusDistribution;
}
