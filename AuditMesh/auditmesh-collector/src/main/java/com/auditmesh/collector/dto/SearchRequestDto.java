package com.auditmesh.collector.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * AuditMesh v2 — Advanced search request DTO.
 *
 * <p>Supports partial LIKE substring search across applicationName, traceId, url, instanceId,
 * plus date ranges, status codes, and latency filters.
 */
@Data
@NoArgsConstructor
public class SearchRequestDto {
    private String  traceId;
    private String  applicationName;
    private String  instanceId;
    private String  environment;
    private String  httpMethod;
    private String  url;
    private String  userId;
    private String  actionType;
    private String  correlationId;
    private String  resourceType;
    private Boolean isError;
    private Integer statusCode;
    private Integer statusCodeMin;
    private Integer statusCodeMax;
    private Integer statusCodeFrom;
    private Integer statusCodeTo;
    private Long    minDurationMs;
    private Long    maxDurationMs;
    private Long    durationMsFrom;
    private Long    durationMsTo;
    private Instant fromDate;
    private Instant toDate;
    private Instant fromTime;
    private Instant toTime;

    // Pagination & sorting
    private int    page    = 0;
    private int    size    = 25;
    private String sortBy  = "createdAt";
    private String sortDir = "DESC";

    public Integer getEffectiveStatusCodeMin() {
        return statusCodeMin != null ? statusCodeMin : statusCodeFrom;
    }

    public Integer getEffectiveStatusCodeMax() {
        return statusCodeMax != null ? statusCodeMax : statusCodeTo;
    }

    public Long getEffectiveMinDurationMs() {
        return minDurationMs != null ? minDurationMs : durationMsFrom;
    }

    public Long getEffectiveMaxDurationMs() {
        return maxDurationMs != null ? maxDurationMs : durationMsTo;
    }

    public Instant getEffectiveFromDate() {
        return fromDate != null ? fromDate : fromTime;
    }

    public Instant getEffectiveToDate() {
        return toDate != null ? toDate : toTime;
    }
}
