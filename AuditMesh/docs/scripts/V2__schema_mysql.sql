-- ============================================================================
-- AuditMesh v2 — MySQL 8.0+ Compatible DDL
-- Note: JSONB → JSON, TIMESTAMPTZ → DATETIME(6), UUID → CHAR(36)
-- No GIN indexes (not supported) — use standard indexes instead
-- ============================================================================

-- ============================================================================
-- TABLE: audit_trace
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_trace (
    trace_id              VARCHAR(200)  NOT NULL,
    application_name      VARCHAR(150)  NOT NULL,
    application_version   VARCHAR(100),
    instance_id           VARCHAR(150),
    environment           VARCHAR(50)   DEFAULT 'dev',
    http_method           VARCHAR(10),
    url                   VARCHAR(2000),
    client_ip             VARCHAR(100),
    user_agent            VARCHAR(500),
    referer               VARCHAR(500),
    status_code           INT,
    request_body          LONGTEXT,
    response_body         LONGTEXT,
    duration_ms           BIGINT,
    duration_nanos        BIGINT,
    created_at            DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    tags                  JSON,
    error_count           INT           DEFAULT 0,

    PRIMARY KEY (trace_id),
    INDEX idx_at_app_name    (application_name),
    INDEX idx_at_instance    (instance_id),
    INDEX idx_at_environment (environment),
    INDEX idx_at_created_at  (created_at DESC),
    INDEX idx_at_status_code (status_code),
    INDEX idx_at_duration_ms (duration_ms),
    INDEX idx_at_app_env     (application_name, environment),
    INDEX idx_at_app_created (application_name, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- TABLE: audit_span
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_span (
    span_id                 VARCHAR(200)  NOT NULL,
    trace_id                VARCHAR(200)  NOT NULL,
    parent_span_id          VARCHAR(200),
    event_type              VARCHAR(100),
    function_type           VARCHAR(50),
    business_request_type   VARCHAR(100),
    class_name              VARCHAR(500),
    method_name             VARCHAR(300),
    package_path            VARCHAR(500),
    return_type             VARCHAR(255),
    arguments_json          LONGTEXT,
    response_json           LONGTEXT,
    exception_class         VARCHAR(500),
    exception_message       TEXT,
    exception_stack_trace   TEXT,
    duration_ms             BIGINT,
    duration_nanos          BIGINT,
    created_at              DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    PRIMARY KEY (span_id),
    CONSTRAINT fk_span_trace FOREIGN KEY (trace_id) REFERENCES audit_trace (trace_id) ON DELETE CASCADE,
    INDEX idx_as_trace_id      (trace_id),
    INDEX idx_as_parent        (parent_span_id),
    INDEX idx_as_event_type    (event_type),
    INDEX idx_as_function_type (function_type),
    INDEX idx_as_created_at    (created_at DESC),
    INDEX idx_as_class_method  (class_name(200), method_name(200))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- TABLE: application_instance
-- ============================================================================
CREATE TABLE IF NOT EXISTS application_instance (
    instance_id           VARCHAR(150)  NOT NULL,
    application_name      VARCHAR(150)  NOT NULL,
    application_version   VARCHAR(100),
    environment           VARCHAR(50)   DEFAULT 'dev',
    hostname              VARCHAR(300),
    ip_address            VARCHAR(100),
    last_heartbeat        DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    status                VARCHAR(20)   DEFAULT 'ACTIVE',
    request_count         BIGINT        DEFAULT 0,
    error_count           BIGINT        DEFAULT 0,
    avg_response_ms       DOUBLE        DEFAULT 0.0,
    tags                  JSON,

    PRIMARY KEY (instance_id),
    INDEX idx_ai_app_name    (application_name),
    INDEX idx_ai_status      (status),
    INDEX idx_ai_environment (environment),
    INDEX idx_ai_heartbeat   (last_heartbeat DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- TABLE: audit_log_import
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_log_import (
    id                    CHAR(36)      NOT NULL,
    application_name      VARCHAR(200),
    application_version   VARCHAR(200),
    file_name             VARCHAR(500),
    file_size             BIGINT,
    status                VARCHAR(50)   NOT NULL DEFAULT 'PENDING',
    records_processed     INT           DEFAULT 0,
    records_skipped       INT           DEFAULT 0,
    error_message         TEXT,
    file_format           VARCHAR(50)   DEFAULT 'JSON_BATCH',
    submitted_by          VARCHAR(200),
    created_at            DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    started_at            DATETIME(6),
    completed_at          DATETIME(6),

    PRIMARY KEY (id),
    INDEX idx_ali_status   (status),
    INDEX idx_ali_created  (created_at DESC),
    INDEX idx_ali_app      (application_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- CLEANUP PROCEDURE — delete traces older than N days
-- Usage: CALL cleanup_old_traces(90);
-- ============================================================================
DELIMITER //
CREATE PROCEDURE IF NOT EXISTS cleanup_old_traces(IN days_to_keep INT)
BEGIN
    DELETE FROM audit_trace
    WHERE created_at < DATE_SUB(NOW(), INTERVAL days_to_keep DAY);
    SELECT ROW_COUNT() AS deleted_count;
END //
DELIMITER ;
