package com.auditmesh.collector.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * AuditMesh v2 — Full trace tree response (for waterfall view).
 */
@Data
@NoArgsConstructor
public class TraceTreeDto {
    private String  traceId;
    private String  applicationName;
    private String  applicationVersion;
    private String  instanceId;
    private String  environment;
    private String  httpMethod;
    private String  url;
    private String  clientIp;
    private String  userAgent;
    private Integer statusCode;
    private Long    durationMs;
    private String  createdAt;
    private String  requestBody;
    private String  responseBody;
    private List<SpanNodeDto> rootSpans;
}
