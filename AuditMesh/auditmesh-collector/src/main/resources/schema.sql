-- ─────────────────────────────────────────────────────────────────────────────
-- AuditMesh v2 — PostgreSQL Schema
-- Version: 2.1.0 — Production-Ready
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Extensions ────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- Fast LIKE/ILIKE on URL/class names
CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- gen_random_uuid()

-- ─────────────────────────────────────────────────────────────────────────────
-- RBAC: Roles
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sys_role (
    role_id     INT          PRIMARY KEY,
    role_name   VARCHAR(50)  NOT NULL UNIQUE,
    description VARCHAR(200)
);

-- ─────────────────────────────────────────────────────────────────────────────
-- RBAC: Users (dashboard login / API auth)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sys_auth_user (
    user_id     BIGSERIAL    PRIMARY KEY,
    username    VARCHAR(100) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    email       VARCHAR(200),
    full_name   VARCHAR(200),
    role_id     INT          NOT NULL DEFAULT 2 REFERENCES sys_role(role_id),
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    is_locked   BOOLEAN      NOT NULL DEFAULT FALSE,
    last_login  TIMESTAMPTZ,
    status      INT          NOT NULL DEFAULT 1,  -- 1=ACTIVE, 9=DELETED
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_usr_username ON sys_auth_user(username);
CREATE INDEX IF NOT EXISTS idx_usr_status   ON sys_auth_user(status);

-- ─────────────────────────────────────────────────────────────────────────────
-- RBAC: Refresh Tokens
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sys_refresh_token (
    token_id    BIGSERIAL    PRIMARY KEY,
    user_id     BIGINT       NOT NULL REFERENCES sys_auth_user(user_id) ON DELETE CASCADE,
    token       VARCHAR(500) NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ  NOT NULL,
    revoked     BOOLEAN      NOT NULL DEFAULT FALSE,
    device_info VARCHAR(300),
    ip_address  VARCHAR(100),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rt_user_id   ON sys_refresh_token(user_id);
CREATE INDEX IF NOT EXISTS idx_rt_token     ON sys_refresh_token(token);
CREATE INDEX IF NOT EXISTS idx_rt_revoked   ON sys_refresh_token(revoked);
CREATE INDEX IF NOT EXISTS idx_rt_expires   ON sys_refresh_token(expires_at);

-- ─────────────────────────────────────────────────────────────────────────────
-- Application Instances
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS application_instance (
    instance_id         VARCHAR(150)     NOT NULL,
    application_name    VARCHAR(150)     NOT NULL,
    application_version VARCHAR(100),
    environment         VARCHAR(50)      NOT NULL DEFAULT 'dev',
    hostname            VARCHAR(300),
    ip_address          VARCHAR(100),
    last_heartbeat      TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    status              VARCHAR(20)      NOT NULL DEFAULT 'ACTIVE',
    status_code         INT              NOT NULL DEFAULT 1,  -- 1=ACTIVE, 0=OFFLINE, 9=DELETED
    request_count       BIGINT           NOT NULL DEFAULT 0,
    error_count         BIGINT           NOT NULL DEFAULT 0,
    avg_response_ms     DOUBLE PRECISION DEFAULT 0.0,
    tags                JSONB,
    metadata            JSONB,            -- arbitrary labels: JVM info, region, pod name, etc.
    created_at          TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ,
    CONSTRAINT pk_application_instance PRIMARY KEY (instance_id)
);

-- Idempotent migrations for existing databases
ALTER TABLE application_instance ADD COLUMN IF NOT EXISTS status_code INT         NOT NULL DEFAULT 1;
ALTER TABLE application_instance ADD COLUMN IF NOT EXISTS metadata    JSONB;
ALTER TABLE application_instance ADD COLUMN IF NOT EXISTS created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE application_instance ADD COLUMN IF NOT EXISTS deleted_at  TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_ai_app_name   ON application_instance(application_name);
CREATE INDEX IF NOT EXISTS idx_ai_status     ON application_instance(status);
CREATE INDEX IF NOT EXISTS idx_ai_status_cd  ON application_instance(status_code);
CREATE INDEX IF NOT EXISTS idx_ai_deleted_at ON application_instance(deleted_at);
CREATE INDEX IF NOT EXISTS idx_ai_env        ON application_instance(environment);
CREATE INDEX IF NOT EXISTS idx_ai_heartbeat  ON application_instance(last_heartbeat DESC);

-- ─────────────────────────────────────────────────────────────────────────────
-- Audit Traces
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_trace (
    trace_id            VARCHAR(64)  NOT NULL,
    application_name    VARCHAR(150) NOT NULL,
    application_version VARCHAR(100),
    instance_id         VARCHAR(150) NOT NULL,
    environment         VARCHAR(50)  NOT NULL DEFAULT 'dev',

    -- HTTP fields
    http_method         VARCHAR(10),
    url                 VARCHAR(1000),
    client_ip           VARCHAR(100),
    user_agent          VARCHAR(500),
    referer             VARCHAR(500),
    status_code         INT,
    request_body        TEXT,
    response_body       TEXT,
    duration_ms         BIGINT,
    error_count         INT          NOT NULL DEFAULT 0,

    -- User / session tracking (new v2.1)
    user_id             VARCHAR(100),      -- authenticated user ID from JWT/session
    session_id          VARCHAR(100),      -- browser/app session ID
    correlation_id      VARCHAR(100),      -- cross-service correlation ID
    action_type         VARCHAR(50),       -- READ | WRITE | DELETE | LOGIN | EXPORT | ADMIN
    resource_type       VARCHAR(150),      -- e.g. /orders, /users, /products

    -- Derived flags (computed by application, stored for query performance)
    is_error            BOOLEAN      NOT NULL DEFAULT FALSE,  -- status_code >= 400

    tags                JSONB,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_audit_trace PRIMARY KEY (trace_id)
);

-- Idempotent migrations for existing databases
ALTER TABLE audit_trace ADD COLUMN IF NOT EXISTS user_id        VARCHAR(100);
ALTER TABLE audit_trace ADD COLUMN IF NOT EXISTS session_id     VARCHAR(100);
ALTER TABLE audit_trace ADD COLUMN IF NOT EXISTS correlation_id VARCHAR(100);
ALTER TABLE audit_trace ADD COLUMN IF NOT EXISTS action_type    VARCHAR(50);
ALTER TABLE audit_trace ADD COLUMN IF NOT EXISTS resource_type  VARCHAR(150);
ALTER TABLE audit_trace ADD COLUMN IF NOT EXISTS is_error       BOOLEAN NOT NULL DEFAULT FALSE;

-- Core query indexes
CREATE INDEX IF NOT EXISTS idx_at_app_name    ON audit_trace(application_name);
CREATE INDEX IF NOT EXISTS idx_at_status      ON audit_trace(status_code);
CREATE INDEX IF NOT EXISTS idx_at_created_at  ON audit_trace(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_at_instance_id ON audit_trace(instance_id);
CREATE INDEX IF NOT EXISTS idx_at_env         ON audit_trace(environment);
CREATE INDEX IF NOT EXISTS idx_at_duration    ON audit_trace(duration_ms);
CREATE INDEX IF NOT EXISTS idx_at_method      ON audit_trace(http_method);
CREATE INDEX IF NOT EXISTS idx_at_is_error    ON audit_trace(is_error);
CREATE INDEX IF NOT EXISTS idx_at_user_id     ON audit_trace(user_id);
CREATE INDEX IF NOT EXISTS idx_at_action_type ON audit_trace(action_type);
CREATE INDEX IF NOT EXISTS idx_at_resource    ON audit_trace(resource_type);
CREATE INDEX IF NOT EXISTS idx_at_corr_id     ON audit_trace(correlation_id);

-- Composite indexes for common dashboard queries
CREATE INDEX IF NOT EXISTS idx_at_app_created  ON audit_trace(application_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_at_app_status   ON audit_trace(application_name, status_code);
CREATE INDEX IF NOT EXISTS idx_at_url_gin      ON audit_trace USING gin(url gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_at_app_error    ON audit_trace(application_name, is_error, created_at DESC);

-- ─────────────────────────────────────────────────────────────────────────────
-- Audit Spans
-- ─────────────────────────────────────────────────────────────────────────────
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

    -- Span performance enrichment (new v2.1)
    db_query_count        INT,          -- SQL queries executed within this span
    cache_hit             BOOLEAN,      -- whether a cache lookup succeeded
    error_type            VARCHAR(100), -- exception simple class name (quick filter)

    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT pk_audit_span  PRIMARY KEY (span_id),
    CONSTRAINT fk_as_trace_id FOREIGN KEY (trace_id) REFERENCES audit_trace(trace_id) ON DELETE CASCADE
);

-- Idempotent migrations for existing databases
ALTER TABLE audit_span ADD COLUMN IF NOT EXISTS db_query_count INT;
ALTER TABLE audit_span ADD COLUMN IF NOT EXISTS cache_hit      BOOLEAN;
ALTER TABLE audit_span ADD COLUMN IF NOT EXISTS error_type     VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_as_trace_id    ON audit_span(trace_id);
CREATE INDEX IF NOT EXISTS idx_as_parent_span ON audit_span(parent_span_id);
CREATE INDEX IF NOT EXISTS idx_as_event_type  ON audit_span(event_type);
CREATE INDEX IF NOT EXISTS idx_as_class       ON audit_span(class_name);
CREATE INDEX IF NOT EXISTS idx_as_method      ON audit_span(method_name);
CREATE INDEX IF NOT EXISTS idx_as_func_type   ON audit_span(function_type);
CREATE INDEX IF NOT EXISTS idx_as_created_at  ON audit_span(created_at);
CREATE INDEX IF NOT EXISTS idx_as_error_type  ON audit_span(error_type);
CREATE INDEX IF NOT EXISTS idx_as_class_gin   ON audit_span USING gin(class_name gin_trgm_ops);

-- ─────────────────────────────────────────────────────────────────────────────
-- Log Import Jobs
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log_import (
    id                  BIGSERIAL    PRIMARY KEY,
    application_name    VARCHAR(150),
    application_version VARCHAR(100),
    file_name           VARCHAR(500) NOT NULL,
    file_size           BIGINT,
    status              VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    records_processed   BIGINT       NOT NULL DEFAULT 0,
    records_skipped     BIGINT       NOT NULL DEFAULT 0,
    error_message       TEXT,
    file_format         VARCHAR(20),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ali_status     ON audit_log_import(status);
CREATE INDEX IF NOT EXISTS idx_ali_created_at ON audit_log_import(created_at DESC);

-- ─────────────────────────────────────────────────────────────────────────────
-- Comments (Documentation)
-- ─────────────────────────────────────────────────────────────────────────────
COMMENT ON TABLE sys_role          IS 'RBAC role definitions — ADMIN(1), VIEWER(2), OPERATOR(3)';
COMMENT ON TABLE sys_auth_user     IS 'Dashboard login users with RBAC roles';
COMMENT ON TABLE sys_refresh_token IS 'JWT refresh tokens — revocable, per-device';
COMMENT ON TABLE application_instance IS 'Registered microservice instances with live health stats and soft-delete';
COMMENT ON TABLE audit_trace       IS 'Root HTTP trace records — one per incoming HTTP request';
COMMENT ON TABLE audit_span        IS 'Method execution spans — children of audit_trace';
COMMENT ON COLUMN audit_trace.user_id        IS 'Authenticated user ID extracted from request JWT/session';
COMMENT ON COLUMN audit_trace.session_id     IS 'Browser/app session identifier for user journey tracking';
COMMENT ON COLUMN audit_trace.correlation_id IS 'Cross-service correlation ID for distributed tracing';
COMMENT ON COLUMN audit_trace.action_type    IS 'READ | WRITE | DELETE | LOGIN | EXPORT | ADMIN';
COMMENT ON COLUMN audit_trace.is_error       IS 'True if status_code >= 400 — optimized error rate queries';
COMMENT ON COLUMN audit_trace.tags           IS 'JSONB map for custom metadata labels from microservices';
COMMENT ON COLUMN audit_span.function_type   IS 'CONTROLLER | SERVICE | REPOSITORY | COMPONENT';
COMMENT ON COLUMN audit_span.db_query_count  IS 'Number of SQL queries executed within this method span';
COMMENT ON COLUMN audit_span.error_type      IS 'Exception simple class name for quick error filtering';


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
