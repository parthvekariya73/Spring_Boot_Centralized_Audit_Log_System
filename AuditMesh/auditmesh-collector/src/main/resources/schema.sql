-- ─────────────────────────────────────────────────────────────────────────────
-- AuditMesh v2 — PostgreSQL Schema
-- Version: 2.0.0
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Extensions ────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- For fast LIKE searches on URL/class names

-- ── Application Instances ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS application_instance (
    instance_id         VARCHAR(150) NOT NULL,
    application_name    VARCHAR(150) NOT NULL,
    application_version VARCHAR(100),
    environment         VARCHAR(50)  NOT NULL DEFAULT 'dev',
    hostname            VARCHAR(300),
    ip_address          VARCHAR(100),
    last_heartbeat      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    status              VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    status_code         INT          NOT NULL DEFAULT 1,  -- 1 = ACTIVE, 0 = OFFLINE, 9 = DELETED
    request_count       BIGINT       NOT NULL DEFAULT 0,
    error_count         BIGINT       NOT NULL DEFAULT 0,
    avg_response_ms     DOUBLE PRECISION DEFAULT 0.0,
    tags                JSONB,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ,
    CONSTRAINT pk_application_instance PRIMARY KEY (instance_id)
);

ALTER TABLE application_instance ADD COLUMN IF NOT EXISTS status_code INT NOT NULL DEFAULT 1;
ALTER TABLE application_instance ADD COLUMN IF NOT EXISTS created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE application_instance ADD COLUMN IF NOT EXISTS deleted_at  TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_ai_app_name   ON application_instance(application_name);
CREATE INDEX IF NOT EXISTS idx_ai_status     ON application_instance(status);
CREATE INDEX IF NOT EXISTS idx_ai_status_cd  ON application_instance(status_code);
CREATE INDEX IF NOT EXISTS idx_ai_deleted_at ON application_instance(deleted_at);
CREATE INDEX IF NOT EXISTS idx_ai_env        ON application_instance(environment);
CREATE INDEX IF NOT EXISTS idx_ai_heartbeat  ON application_instance(last_heartbeat DESC);

-- ── Audit Traces ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_trace (
    trace_id            VARCHAR(64)    NOT NULL,
    application_name    VARCHAR(150)   NOT NULL,
    application_version VARCHAR(100),
    instance_id         VARCHAR(150)   NOT NULL,
    environment         VARCHAR(50)    NOT NULL DEFAULT 'dev',
    http_method         VARCHAR(10),
    url                 VARCHAR(1000),
    client_ip           VARCHAR(100),
    user_agent          VARCHAR(500),
    referer             VARCHAR(500),
    status_code         INT,
    request_body        TEXT,
    response_body       TEXT,
    duration_ms         BIGINT,
    error_count         INT            NOT NULL DEFAULT 0,
    tags                JSONB,
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_audit_trace PRIMARY KEY (trace_id)
);

CREATE INDEX IF NOT EXISTS idx_at_app_name    ON audit_trace(application_name);
CREATE INDEX IF NOT EXISTS idx_at_status      ON audit_trace(status_code);
CREATE INDEX IF NOT EXISTS idx_at_created_at  ON audit_trace(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_at_instance_id ON audit_trace(instance_id);
CREATE INDEX IF NOT EXISTS idx_at_env         ON audit_trace(environment);
CREATE INDEX IF NOT EXISTS idx_at_duration    ON audit_trace(duration_ms);
CREATE INDEX IF NOT EXISTS idx_at_method      ON audit_trace(http_method);

-- Composite indexes for common dashboard queries
CREATE INDEX IF NOT EXISTS idx_at_app_created  ON audit_trace(application_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_at_app_status   ON audit_trace(application_name, status_code);
CREATE INDEX IF NOT EXISTS idx_at_url_gin      ON audit_trace USING gin(url gin_trgm_ops);

-- ── Audit Spans ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_span (
    span_id               VARCHAR(64)  NOT NULL,
    trace_id              VARCHAR(64)  NOT NULL,
    parent_span_id        VARCHAR(64),
    event_type            VARCHAR(30)  NOT NULL,
    function_type         VARCHAR(50),
    business_request_type VARCHAR(100),
    class_name            VARCHAR(300),
    package_path          VARCHAR(500),
    method_name           VARCHAR(200),
    return_type           VARCHAR(255),
    arguments_json        TEXT,
    response_json         TEXT,
    exception_class       VARCHAR(300),
    exception_message     TEXT,
    exception_stack_trace TEXT,
    duration_ms           BIGINT,
    duration_nanos        BIGINT,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_audit_span  PRIMARY KEY (span_id),
    CONSTRAINT fk_as_trace_id FOREIGN KEY (trace_id) REFERENCES audit_trace(trace_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_as_trace_id    ON audit_span(trace_id);
CREATE INDEX IF NOT EXISTS idx_as_parent_span ON audit_span(parent_span_id);
CREATE INDEX IF NOT EXISTS idx_as_event_type  ON audit_span(event_type);
CREATE INDEX IF NOT EXISTS idx_as_class       ON audit_span(class_name);
CREATE INDEX IF NOT EXISTS idx_as_method      ON audit_span(method_name);
CREATE INDEX IF NOT EXISTS idx_as_func_type   ON audit_span(function_type);
CREATE INDEX IF NOT EXISTS idx_as_created_at  ON audit_span(created_at);
CREATE INDEX IF NOT EXISTS idx_as_class_gin   ON audit_span USING gin(class_name gin_trgm_ops);

-- ─────────────────────────────────────────────────────────────────────────────
-- Comments for documentation
-- ─────────────────────────────────────────────────────────────────────────────
COMMENT ON TABLE application_instance IS 'Registered microservice instances with live health stats';
COMMENT ON TABLE audit_trace          IS 'Root HTTP trace records — one per incoming HTTP request';
COMMENT ON TABLE audit_span           IS 'Method execution spans — children of audit_trace';
COMMENT ON COLUMN audit_trace.tags    IS 'JSONB map for custom metadata labels from microservices';
COMMENT ON COLUMN audit_span.function_type IS 'CONTROLLER | SERVICE | REPOSITORY | COMPONENT';
