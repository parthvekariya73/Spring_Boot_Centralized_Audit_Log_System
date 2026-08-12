package com.auditmesh.collector.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

/**
 * AuditMesh v2 — Tracks log file import jobs (ported from old-version Spring Batch feature).
 *
 * <p>Each row represents one file upload/import operation. The dashboard's
 * "Log Import" page polls this entity for job status and progress.
 *
 * <p>Status lifecycle: {@code PENDING → PROCESSING → COMPLETED | FAILED}
 */
@Entity
@Table(
    name = "audit_log_import",
    indexes = {
        @Index(name = "idx_ali_status",   columnList = "status"),
        @Index(name = "idx_ali_created",  columnList = "created_at DESC"),
        @Index(name = "idx_ali_app",      columnList = "application_name")
    }
)
@Data
@NoArgsConstructor
public class AuditLogImport {

    @Id
    @Column(name = "id", columnDefinition = "uuid", updatable = false, nullable = false)
    private UUID id = UUID.randomUUID();

    @Column(name = "application_name", length = 200)
    private String applicationName;

    @Column(name = "application_version", length = 200)
    private String applicationVersion;

    @Column(name = "file_name", length = 500)
    private String fileName;

    @Column(name = "file_size")
    private Long fileSize;

    /**
     * Import job status.
     * PENDING → PROCESSING → COMPLETED | FAILED
     */
    @Column(name = "status", length = 50, nullable = false)
    private String status = "PENDING";

    /** Number of audit records successfully processed. */
    @Column(name = "records_processed")
    private Integer recordsProcessed = 0;

    /** Number of records skipped due to parse errors. */
    @Column(name = "records_skipped")
    private Integer recordsSkipped = 0;

    /** Human-readable error message if status = FAILED. */
    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    /** Format of the imported file: JSON_BATCH | OLD_VERSION_LOG | CSV */
    @Column(name = "file_format", length = 50)
    private String fileFormat = "JSON_BATCH";

    @Column(name = "created_at", updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    /** The user/client who submitted this import job. */
    @Column(name = "submitted_by", length = 200)
    private String submittedBy;
}
