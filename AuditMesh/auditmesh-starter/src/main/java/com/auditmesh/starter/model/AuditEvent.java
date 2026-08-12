package com.auditmesh.starter.model;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Map;

/**
 * AuditMesh v2 Audit Event — the core DTO shipped from any microservice to the collector.
 *
 * <p>Merges HTTP trace data (from {@link EventType#HTTP_REQUEST}), method execution spans
 * (from {@link EventType#METHOD_EXECUTION}), and business request markers
 * (from {@link EventType#BUSINESS_REQUEST}).
 */
@Data
@NoArgsConstructor
public class AuditEvent {

    // ─── Trace Context ─────────────────────────────────────────────────────────
    /** W3C / AuditMesh trace ID — ties all spans in one HTTP request together. */
    private String traceId;

    /** Unique ID of this span. */
    private String spanId;

    /** Parent span ID (null for root spans). */
    private String parentSpanId;

    // ─── Instance Identity ────────────────────────────────────────────────────
    private String applicationName;
    private String applicationVersion;
    private String instanceId;
    private String environment;

    // ─── Event Classification ─────────────────────────────────────────────────
    /** Type of this event (HTTP_REQUEST, METHOD_EXECUTION, EXCEPTION, BUSINESS_REQUEST). */
    private EventType eventType;

    /** Function type label (CONTROLLER, SERVICE, REPOSITORY, COMPONENT). */
    private String functionType;

    /** Business request type (from old-version BusinessRequest concept). */
    private String businessRequestType;

    // ─── HTTP Request Fields ─────────────────────────────────────────────────
    private String httpMethod;
    private String url;
    private String clientIp;
    private String userAgent;
    private String referer;
    private Integer statusCode;

    /** HTTP request body (captured only if captureRequestBody=true). */
    private String requestBody;

    /** HTTP response body (captured only if captureResponseBody=true). */
    private String responseBody;

    // ─── Method Execution Fields ──────────────────────────────────────────────
    private String className;
    private String methodName;
    private String packagePath;
    private String returnType;
    private String argumentsJson;
    private String responseJson;

    // ─── Exception Fields ─────────────────────────────────────────────────────
    private String exceptionClass;
    private String exceptionMessage;
    private String exceptionStackTrace;

    // ─── Timing ───────────────────────────────────────────────────────────────
    private Long durationMs;
    private Long durationNanos;
    private Instant timestamp = Instant.now();

    // ─── Extensibility ────────────────────────────────────────────────────────
    /** Custom key-value tags for any extra metadata. */
    private Map<String, String> tags;
}
