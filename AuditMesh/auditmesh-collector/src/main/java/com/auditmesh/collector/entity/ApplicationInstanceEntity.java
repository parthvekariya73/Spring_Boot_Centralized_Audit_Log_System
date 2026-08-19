package com.auditmesh.collector.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;

/**
 * AuditMesh v2 — Application Instance registration entity.
 *
 * <p>Tracks every unique microservice instance that connects to the collector.
 * Updated on every heartbeat event. Used by the dashboard "Services & Instances" view.
 *
 * <p>New in v2:
 * <ul>
 *   <li>{@code applicationVersion} — semantic version</li>
 *   <li>{@code hostname} — server hostname</li>
 *   <li>{@code ipAddress} — server IP</li>
 *   <li>{@code requestCount} / {@code errorCount} / {@code avgResponseMs} — live stats</li>
 *   <li>{@code tags} — JSONB custom labels</li>
 * </ul>
 */
@Entity
@Table(
    name = "application_instance",
    indexes = {
        @Index(name = "idx_ai_app_name", columnList = "application_name"),
        @Index(name = "idx_ai_status",   columnList = "status"),
        @Index(name = "idx_ai_env",      columnList = "environment"),
        @Index(name = "idx_ai_heartbeat", columnList = "last_heartbeat DESC")
    }
)
@Data
@NoArgsConstructor
public class ApplicationInstanceEntity {

    @Id
    @Column(name = "instance_id", length = 150, nullable = false)
    private String instanceId;

    @Column(name = "application_name", nullable = false, length = 150)
    private String applicationName;

    @Column(name = "application_version", length = 100)
    private String applicationVersion;

    @Column(name = "environment", length = 50)
    private String environment = "dev";

    @Column(name = "hostname", length = 300)
    private String hostname;

    @Column(name = "ip_address", length = 100)
    private String ipAddress;

    @Column(name = "last_heartbeat", nullable = false)
    private Instant lastHeartbeat = Instant.now();

    @Column(name = "status", length = 20)
    private String status = "ACTIVE";

    @Column(name = "status_code", nullable = false)
    private Integer statusCode = 1; // 1 = ACTIVE, 0 = OFFLINE, 9 = DELETED

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "deleted_at")
    private Instant deletedAt;

    // ── Live Stats ─────────────────────────────────────────────────────────────
    @Column(name = "request_count")
    private Long requestCount = 0L;

    @Column(name = "error_count")
    private Long errorCount = 0L;

    @Column(name = "avg_response_ms")
    private Double avgResponseMs = 0.0;

    // ── Custom Tags (JSONB) ────────────────────────────────────────────────────
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "tags", columnDefinition = "jsonb")
    private Map<String, String> tags;

    public ApplicationInstanceEntity(String instanceId, String applicationName, String environment) {
        this.instanceId      = instanceId;
        this.applicationName = applicationName;
        this.environment     = environment;
        this.lastHeartbeat   = Instant.now();
        this.createdAt       = Instant.now();
        this.status          = "ACTIVE";
        this.statusCode      = 1;
        this.deletedAt       = null;
    }

    public ApplicationInstanceEntity(String instanceId, String applicationName,
                                     String applicationVersion, String environment) {
        this(instanceId, applicationName, environment);
        this.applicationVersion = applicationVersion;
    }

    // ── Lifecycle & Soft-Delete Helpers ─────────────────────────────────────────

    public void markActive() {
        this.status = "ACTIVE";
        this.statusCode = 1;
        this.deletedAt = null;
    }

    public void markOffline() {
        this.status = "OFFLINE";
        this.statusCode = 0;
    }

    public void markDeleted() {
        this.status = "DELETED";
        this.statusCode = 9;
        this.deletedAt = Instant.now();
    }

    public boolean isDeleted() {
        return deletedAt != null || "DELETED".equalsIgnoreCase(status) || (statusCode != null && statusCode == 9);
    }
}
