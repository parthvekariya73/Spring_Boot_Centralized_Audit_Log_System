package com.auditmesh.collector.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * AuditMesh v2 — Advanced search request DTO.
 *
 * <p>Supports all v1 filters plus new v2 additions:
 * date range, min/max duration, environment, instance ID filters.
 */
@Data
@NoArgsConstructor
public class SearchRequestDto {
    private String  applicationName;
    private String  instanceId;
    private String  environment;
    private String  httpMethod;
    private String  url;
    private Integer statusCode;
    private Integer statusCodeMin; // e.g. 400 to catch all 4xx
    private Integer statusCodeMax; // e.g. 499
    private Long    minDurationMs;
    private Long    maxDurationMs;
    private Instant fromDate;
    private Instant toDate;

    // Pagination & sorting
    private int    page    = 0;
    private int    size    = 25;
    private String sortBy  = "createdAt";
    private String sortDir = "DESC";
}
