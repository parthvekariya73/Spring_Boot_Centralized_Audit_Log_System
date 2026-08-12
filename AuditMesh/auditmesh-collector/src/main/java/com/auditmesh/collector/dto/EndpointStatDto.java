package com.auditmesh.collector.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * AuditMesh v2 — Per-endpoint performance statistics.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class EndpointStatDto {
    private String url;
    private String method;
    private long   requestCount;
    private double avgDurationMs;
    private long   maxDurationMs;
}
