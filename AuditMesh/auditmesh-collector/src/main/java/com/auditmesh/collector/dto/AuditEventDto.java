package com.auditmesh.collector.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Map;

/**
 * AuditMesh v2 — Inbound audit event DTO.
 * Sent from auditmesh-starter to collector via Kafka (primary) or HTTP (fallback).
 *
 * <p>Version 2.1 additions: userId, sessionId, correlationId, actionType, resourceType,
 * dbQueryCount, cacheHit, errorType.
 */
@Data
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class AuditEventDto {

    // ── Trace identifiers ──────────────────────────────────────────────────────
    private String  traceId;
    private String  spanId;
    private String  parentSpanId;

    // ── Application context ────────────────────────────────────────────────────
    private String  applicationName;
    private String  applicationVersion;
    private String  instanceId;
    private String  environment;

    // ── HTTP request fields ────────────────────────────────────────────────────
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

    // ── Method execution ───────────────────────────────────────────────────────
    private String  className;
    private String  methodName;
    private String  packagePath;
    private String  returnType;
    private String  argumentsJson;
    private String  responseJson;

    // ── Error information ──────────────────────────────────────────────────────
    private String  exceptionClass;
    private String  exceptionMessage;
    private String  exceptionStackTrace;

    // ── Performance ────────────────────────────────────────────────────────────
    private Long    durationMs;
    private Long    durationNanos;

    // ── User / session tracking (v2.1) ─────────────────────────────────────────
    private String  userId;          // authenticated user ID from JWT/session
    private String  sessionId;       // browser/app session ID
    private String  correlationId;   // cross-service correlation ID
    private String  actionType;      // READ | WRITE | DELETE | LOGIN | EXPORT | ADMIN
    private String  resourceType;    // e.g. /orders, /users

    // ── Span enrichment (v2.1) ─────────────────────────────────────────────────
    private Integer dbQueryCount;    // SQL queries in this span
    private Boolean cacheHit;        // cache lookup result
    private String  errorType;       // exception simple class name

    // ── Metadata ───────────────────────────────────────────────────────────────
    private Instant timestamp;
    private Map<String, String> tags;
}
