package com.auditmesh.collector.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * AuditMesh v2 — Root HTTP trace entity.
 *
 * <p>Every incoming HTTP request intercepted by an auditmesh-starter creates one
 * AuditTrace. Related method execution spans are stored as {@link AuditSpan} children.
 *
 * <p>New in v2:
 * <ul>
 *   <li>{@code requestBody} / {@code responseBody} — optional captured bodies</li>
 *   <li>{@code userAgent} / {@code referer} — HTTP headers</li>
 *   <li>{@code applicationVersion} — semantic versioning</li>
 *   <li>{@code tags} — JSONB map for custom metadata</li>
 *   <li>{@code errorCount} — pre-computed error count for analytics</li>
 * </ul>
 */
@Entity
@Table(
    name = "audit_trace",
    indexes = {
        @Index(name = "idx_at_app_name",    columnList = "application_name"),
        @Index(name = "idx_at_status",      columnList = "status_code"),
        @Index(name = "idx_at_created_at",  columnList = "created_at DESC"),
        @Index(name = "idx_at_instance_id", columnList = "instance_id"),
        @Index(name = "idx_at_env",         columnList = "environment"),
        @Index(name = "idx_at_duration",    columnList = "duration_ms"),
        @Index(name = "idx_at_method",      columnList = "http_method"),
        @Index(name = "idx_at_is_error",    columnList = "is_error"),
        @Index(name = "idx_at_user_id",     columnList = "user_id"),
        @Index(name = "idx_at_action_type", columnList = "action_type"),
        @Index(name = "idx_at_corr_id",     columnList = "correlation_id")
    }
)
@Data
@NoArgsConstructor
public class AuditTrace {

    @Id
    @Column(name = "trace_id", length = 64, nullable = false)
    private String traceId;

    @Column(name = "application_name", nullable = false, length = 150)
    private String applicationName;

    @Column(name = "application_version", length = 100)
    private String applicationVersion;

    @Column(name = "instance_id", nullable = false, length = 150)
    private String instanceId;

    @Column(name = "environment", length = 50)
    private String environment = "dev";

    // ── HTTP Fields ────────────────────────────────────────────────────────────
    @Column(name = "http_method", length = 10)
    private String httpMethod;

    @Column(name = "url", length = 1000)
    private String url;

    @Column(name = "client_ip", length = 100)
    private String clientIp;

    @Column(name = "user_agent", length = 500)
    private String userAgent;

    @Column(name = "referer", length = 500)
    private String referer;

    @Column(name = "status_code")
    private Integer statusCode;

    @Column(name = "request_body", columnDefinition = "TEXT")
    private String requestBody;

    @Column(name = "response_body", columnDefinition = "TEXT")
    private String responseBody;

    // ── User / Session Tracking (v2.1) ─────────────────────────────────────────
    @Column(name = "user_id", length = 100)
    private String userId;

    @Column(name = "session_id", length = 100)
    private String sessionId;

    @Column(name = "correlation_id", length = 100)
    private String correlationId;

    @Column(name = "action_type", length = 50)
    private String actionType;

    @Column(name = "resource_type", length = 150)
    private String resourceType;

    // ── Derived Error Flag ─────────────────────────────────────────────────────
    @Column(name = "is_error", nullable = false)
    private boolean isError = false;

    // ── Timing ─────────────────────────────────────────────────────────────────
    @Column(name = "duration_ms")
    private Long durationMs;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    // ── Analytics Fields ───────────────────────────────────────────────────────
    @Column(name = "error_count")
    private Integer errorCount = 0;

    // ── Custom Tags (JSONB) ────────────────────────────────────────────────────
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "tags", columnDefinition = "jsonb")
    private Map<String, String> tags;

    // ── Relationships ──────────────────────────────────────────────────────────
    @OneToMany(mappedBy = "trace", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<AuditSpan> spans = new ArrayList<>();
}
