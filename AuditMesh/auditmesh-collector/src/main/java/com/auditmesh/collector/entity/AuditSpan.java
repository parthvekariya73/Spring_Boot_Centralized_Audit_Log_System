package com.auditmesh.collector.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * AuditMesh v2 — Method execution span entity.
 *
 * <p>New in v2 (from old-version merger):
 * <ul>
 *   <li>{@code functionType} — CONTROLLER, SERVICE, REPOSITORY, COMPONENT</li>
 *   <li>{@code businessRequestType} — business marker (from old-version BusinessRequest)</li>
 *   <li>{@code packagePath} — full package of the declaring class</li>
 *   <li>{@code returnType} — return type simple name</li>
 *   <li>{@code exceptionStackTrace} — condensed stack trace for errors</li>
 * </ul>
 */
@Entity
@Table(
    name = "audit_span",
    indexes = {
        @Index(name = "idx_as_trace_id",    columnList = "trace_id"),
        @Index(name = "idx_as_parent_span", columnList = "parent_span_id"),
        @Index(name = "idx_as_event_type",  columnList = "event_type"),
        @Index(name = "idx_as_class",       columnList = "class_name"),
        @Index(name = "idx_as_method",      columnList = "method_name"),
        @Index(name = "idx_as_func_type",   columnList = "function_type"),
        @Index(name = "idx_as_error_type",  columnList = "error_type"),
        @Index(name = "idx_as_created_at",  columnList = "created_at")
    }
)
@Data
@NoArgsConstructor
public class AuditSpan {

    @Id
    @Column(name = "span_id", length = 64, nullable = false)
    private String spanId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trace_id", nullable = false)
    @JsonIgnore
    private AuditTrace trace;

    @Column(name = "parent_span_id", length = 64)
    private String parentSpanId;

    @Column(name = "event_type", nullable = false, length = 30)
    private String eventType;

    // ── Method Info ────────────────────────────────────────────────────────────
    @Column(name = "function_type", length = 50)
    private String functionType; // CONTROLLER | SERVICE | REPOSITORY | COMPONENT

    @Column(name = "business_request_type", length = 100)
    private String businessRequestType;

    @Column(name = "class_name", length = 300)
    private String className;

    @Column(name = "package_path", length = 500)
    private String packagePath;

    @Column(name = "method_name", length = 200)
    private String methodName;

    @Column(name = "return_type", length = 255)
    private String returnType;

    // ── Payload ────────────────────────────────────────────────────────────────
    @Column(name = "arguments_json", columnDefinition = "TEXT")
    private String argumentsJson;

    @Column(name = "response_json", columnDefinition = "TEXT")
    private String responseJson;

    // ── Exception ──────────────────────────────────────────────────────────────
    @Column(name = "exception_class", length = 300)
    private String exceptionClass;

    @Column(name = "exception_message", columnDefinition = "TEXT")
    private String exceptionMessage;

    @Column(name = "exception_stack_trace", columnDefinition = "TEXT")
    private String exceptionStackTrace;

    // ── Span Enrichment (v2.1) ─────────────────────────────────────────────────
    @Column(name = "db_query_count")
    private Integer dbQueryCount;

    @Column(name = "cache_hit")
    private Boolean cacheHit;

    @Column(name = "error_type", length = 100)
    private String errorType;

    // ── Timing ────────────────────────────────────────────────────────────────
    @Column(name = "duration_ms")
    private Long durationMs;

    @Column(name = "duration_nanos")
    private Long durationNanos;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
}
