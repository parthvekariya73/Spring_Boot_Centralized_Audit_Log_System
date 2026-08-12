-- ============================================================================
-- AuditMesh v2 — Complete PostgreSQL DDL
-- Compatible with PostgreSQL 14+
-- Run this script to initialize or migrate to v2 schema
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- for text search indexes

-- ============================================================================
-- TABLE: audit_trace
-- Root HTTP request trace — one row per incoming HTTP request
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_trace (
    trace_id              VARCHAR(200)  NOT NULL,
    application_name      VARCHAR(150)  NOT NULL,
    application_version   VARCHAR(100),
    instance_id           VARCHAR(150),
    environment           VARCHAR(50)   DEFAULT 'dev',

    -- HTTP fields
    http_method           VARCHAR(10),
    url                   VARCHAR(2000),
    client_ip             VARCHAR(100),
    user_agent            VARCHAR(500),
    referer               VARCHAR(500),
    status_code           INT,
    request_body          TEXT,
    response_body         TEXT,

    -- Timing
    duration_ms           BIGINT,
    duration_nanos        BIGINT,
    created_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    -- Extensibility
    tags                  JSONB,
    error_count           INT           DEFAULT 0,

    CONSTRAINT pk_audit_trace PRIMARY KEY (trace_id)
);

-- Indexes on audit_trace
CREATE INDEX IF NOT EXISTS idx_at_app_name      ON audit_trace (application_name);
CREATE INDEX IF NOT EXISTS idx_at_instance      ON audit_trace (instance_id);
CREATE INDEX IF NOT EXISTS idx_at_environment   ON audit_trace (environment);
CREATE INDEX IF NOT EXISTS idx_at_created_at    ON audit_trace (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_at_status_code   ON audit_trace (status_code);
CREATE INDEX IF NOT EXISTS idx_at_duration_ms   ON audit_trace (duration_ms);
CREATE INDEX IF NOT EXISTS idx_at_url           ON audit_trace (url);
-- Composite indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_at_app_env       ON audit_trace (application_name, environment);
CREATE INDEX IF NOT EXISTS idx_at_app_created   ON audit_trace (application_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_at_errors        ON audit_trace (application_name, status_code) WHERE status_code >= 400;
-- JSONB index for tag queries
CREATE INDEX IF NOT EXISTS idx_at_tags_gin      ON audit_trace USING GIN (tags);
-- Text search index on URL
CREATE INDEX IF NOT EXISTS idx_at_url_trgm      ON audit_trace USING GIN (url gin_trgm_ops);

-- ============================================================================
-- TABLE: audit_span
-- Method/function execution span — one row per AOP intercepted method call
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_span (
    span_id                 VARCHAR(200)  NOT NULL,
    trace_id                VARCHAR(200)  NOT NULL,
    parent_span_id          VARCHAR(200),

    -- Event classification
    event_type              VARCHAR(100),
    function_type           VARCHAR(50),   -- CONTROLLER | SERVICE | REPOSITORY | COMPONENT | LISTENER | ...
    business_request_type   VARCHAR(100),  -- from @BusinessRequest annotation

    -- Method identification
    class_name              VARCHAR(500),
    method_name             VARCHAR(300),
    package_path            VARCHAR(500),
    return_type             VARCHAR(255),

    -- Captured data
    arguments_json          TEXT,
    response_json           TEXT,

    -- Exception details
    exception_class         VARCHAR(500),
    exception_message       TEXT,
    exception_stack_trace   TEXT,

    -- Timing
    duration_ms             BIGINT,
    duration_nanos          BIGINT,
    created_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT pk_audit_span    PRIMARY KEY (span_id),
    CONSTRAINT fk_span_trace    FOREIGN KEY (trace_id) REFERENCES audit_trace (trace_id) ON DELETE CASCADE
);

-- Indexes on audit_span
CREATE INDEX IF NOT EXISTS idx_as_trace_id      ON audit_span (trace_id);
CREATE INDEX IF NOT EXISTS idx_as_parent        ON audit_span (parent_span_id);
CREATE INDEX IF NOT EXISTS idx_as_event_type    ON audit_span (event_type);
CREATE INDEX IF NOT EXISTS idx_as_function_type ON audit_span (function_type);
CREATE INDEX IF NOT EXISTS idx_as_created_at    ON audit_span (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_as_class_method  ON audit_span (class_name, method_name);
CREATE INDEX IF NOT EXISTS idx_as_exception     ON audit_span (exception_class) WHERE exception_class IS NOT NULL;

-- ============================================================================
-- TABLE: application_instance
-- Registered microservice instances — updated via heartbeat
-- ============================================================================
CREATE TABLE IF NOT EXISTS application_instance (
    instance_id           VARCHAR(150)  NOT NULL,
    application_name      VARCHAR(150)  NOT NULL,
    application_version   VARCHAR(100),
    environment           VARCHAR(50)   DEFAULT 'dev',
    hostname              VARCHAR(300),
    ip_address            VARCHAR(100),
    last_heartbeat        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    status                VARCHAR(20)   DEFAULT 'ACTIVE',

    -- Live stats
    request_count         BIGINT        DEFAULT 0,
    error_count           BIGINT        DEFAULT 0,
    avg_response_ms       DOUBLE PRECISION DEFAULT 0.0,

    -- Custom tags
    tags                  JSONB,

    CONSTRAINT pk_application_instance PRIMARY KEY (instance_id)
);

CREATE INDEX IF NOT EXISTS idx_ai_app_name      ON application_instance (application_name);
CREATE INDEX IF NOT EXISTS idx_ai_status        ON application_instance (status);
CREATE INDEX IF NOT EXISTS idx_ai_environment   ON application_instance (environment);
CREATE INDEX IF NOT EXISTS idx_ai_heartbeat     ON application_instance (last_heartbeat DESC);
CREATE INDEX IF NOT EXISTS idx_ai_tags_gin      ON application_instance USING GIN (tags);

-- ============================================================================
-- TABLE: audit_log_import
-- Tracks async log file import jobs
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_log_import (
    id                    UUID          NOT NULL DEFAULT uuid_generate_v4(),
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
    created_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    started_at            TIMESTAMPTZ,
    completed_at          TIMESTAMPTZ,

    CONSTRAINT pk_audit_log_import PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS idx_ali_status       ON audit_log_import (status);
CREATE INDEX IF NOT EXISTS idx_ali_created      ON audit_log_import (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ali_app          ON audit_log_import (application_name);

-- ============================================================================
-- ANALYTICS HELPER VIEWS
-- ============================================================================

-- Hourly stats view (reusable by analytics queries)
CREATE OR REPLACE VIEW v_hourly_stats AS
SELECT
    date_trunc('hour', created_at)                             AS hour,
    application_name,
    COUNT(*)                                                   AS total_requests,
    SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END)        AS total_errors,
    ROUND(SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) AS error_rate_pct,
    ROUND(AVG(duration_ms)::NUMERIC, 2)                        AS avg_duration_ms,
    MAX(duration_ms)                                           AS max_duration_ms,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY duration_ms)  AS p95_duration_ms
FROM audit_trace
GROUP BY date_trunc('hour', created_at), application_name;

-- Per-endpoint stats view
CREATE OR REPLACE VIEW v_endpoint_stats AS
SELECT
    application_name,
    http_method,
    url,
    COUNT(*)                                                    AS call_count,
    ROUND(AVG(duration_ms)::NUMERIC, 2)                         AS avg_duration_ms,
    MAX(duration_ms)                                            AS max_duration_ms,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY duration_ms)   AS p95_duration_ms,
    SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END)         AS error_count,
    ROUND(SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) AS error_rate_pct
FROM audit_trace
WHERE url IS NOT NULL
GROUP BY application_name, http_method, url;

-- ============================================================================
-- CLEANUP FUNCTION — delete traces older than N days
-- Usage: SELECT cleanup_old_traces(90);
-- ============================================================================
CREATE OR REPLACE FUNCTION cleanup_old_traces(days_to_keep INT DEFAULT 90)
RETURNS INT AS $$
DECLARE
    deleted_count INT;
BEGIN
    DELETE FROM audit_trace
    WHERE created_at < NOW() - (days_to_keep || ' days')::INTERVAL;
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;
