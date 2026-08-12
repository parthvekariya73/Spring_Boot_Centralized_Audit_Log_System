package com.auditmesh.collector.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Map;

/**
 * AuditMesh v2 — Inbound audit event DTO (sent from auditmesh-starter to collector).
 */
@Data
@NoArgsConstructor
public class AuditEventDto {
    private String  traceId;
    private String  spanId;
    private String  parentSpanId;
    private String  applicationName;
    private String  applicationVersion;
    private String  instanceId;
    private String  environment;
    private String  eventType;
    private String  functionType;
    private String  businessRequestType;
    private String  httpMethod;
    private String  url;
    private String  clientIp;
    private String  userAgent;
    private String  referer;
    private Integer statusCode;
    private String  requestBody;
    private String  responseBody;
    private String  className;
    private String  methodName;
    private String  packagePath;
    private String  returnType;
    private String  argumentsJson;
    private String  responseJson;
    private String  exceptionClass;
    private String  exceptionMessage;
    private String  exceptionStackTrace;
    private Long    durationMs;
    private Long    durationNanos;
    private Instant timestamp;
    private Map<String, String> tags;
}
