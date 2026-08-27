-- ─────────────────────────────────────────────────────────────────────────────
-- AuditMesh v2 — MySQL 8.0+ / MariaDB Schema & Seed Script
-- Fully Compatible with MySQL syntax & types
-- ─────────────────────────────────────────────────────────────────────────────

CREATE DATABASE IF NOT EXISTS auditmesh_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE auditmesh_db;

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. RBAC: Roles
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sys_role (
    role_id     INT          PRIMARY KEY,
    role_name   VARCHAR(50)  NOT NULL UNIQUE,
    description VARCHAR(200)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. RBAC: Users (dashboard login / API auth)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sys_auth_user (
    user_id     BIGINT       AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(100) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    email       VARCHAR(200),
    full_name   VARCHAR(200),
    role_id     INT          NOT NULL DEFAULT 2,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    is_locked   BOOLEAN      NOT NULL DEFAULT FALSE,
    last_login  DATETIME(6),
    status      INT          NOT NULL DEFAULT 1,  -- 1=ACTIVE, 9=DELETED
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at  DATETIME(6)  DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    INDEX idx_usr_username (username),
    INDEX idx_usr_status   (status),
    CONSTRAINT fk_user_role FOREIGN KEY (role_id) REFERENCES sys_role(role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. RBAC: Refresh Tokens
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sys_refresh_token (
    token_id    BIGINT       AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT       NOT NULL,
    token       VARCHAR(500) NOT NULL UNIQUE,
    expires_at  DATETIME(6)  NOT NULL,
    revoked     BOOLEAN      NOT NULL DEFAULT FALSE,
    device_info VARCHAR(300),
    ip_address  VARCHAR(100),
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    INDEX idx_rt_user_id   (user_id),
    INDEX idx_rt_token     (token(255)),
    INDEX idx_rt_revoked   (revoked),
    INDEX idx_rt_expires   (expires_at),
    CONSTRAINT fk_rt_user FOREIGN KEY (user_id) REFERENCES sys_auth_user(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Application Instances
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS application_instance (
    instance_id         VARCHAR(150) NOT NULL PRIMARY KEY,
    application_name    VARCHAR(150) NOT NULL,
    application_version VARCHAR(100),
    environment         VARCHAR(50)  NOT NULL DEFAULT 'dev',
    hostname            VARCHAR(300),
    ip_address          VARCHAR(100),
    last_heartbeat      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    status              VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    status_code         INT          NOT NULL DEFAULT 1,  -- 1=ACTIVE, 0=OFFLINE, 9=DELETED
    request_count       BIGINT       NOT NULL DEFAULT 0,
    error_count         BIGINT       NOT NULL DEFAULT 0,
    avg_response_ms     DOUBLE       DEFAULT 0.0,
    tags                JSON,
    metadata            JSON,
    created_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    deleted_at          DATETIME(6),
    INDEX idx_ai_app_name   (application_name),
    INDEX idx_ai_status     (status),
    INDEX idx_ai_status_cd  (status_code),
    INDEX idx_ai_deleted_at (deleted_at),
    INDEX idx_ai_env        (environment),
    INDEX idx_ai_heartbeat  (last_heartbeat)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Audit Traces
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_trace (
    trace_id            VARCHAR(64)  NOT NULL PRIMARY KEY,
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
    request_body        LONGTEXT,
    response_body       LONGTEXT,
    duration_ms         BIGINT,
    error_count         INT          NOT NULL DEFAULT 0,

    -- User / session tracking
    user_id             VARCHAR(100),
    session_id          VARCHAR(100),
    correlation_id      VARCHAR(100),
    action_type         VARCHAR(50),
    resource_type       VARCHAR(150),

    -- Derived flags
    is_error            BOOLEAN      NOT NULL DEFAULT FALSE,

    tags                JSON,
    created_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    INDEX idx_at_app_name     (application_name),
    INDEX idx_at_status       (status_code),
    INDEX idx_at_created_at   (created_at),
    INDEX idx_at_instance_id  (instance_id),
    INDEX idx_at_env          (environment),
    INDEX idx_at_duration     (duration_ms),
    INDEX idx_at_method       (http_method),
    INDEX idx_at_is_error     (is_error),
    INDEX idx_at_user_id      (user_id),
    INDEX idx_at_action_type  (action_type),
    INDEX idx_at_resource     (resource_type),
    INDEX idx_at_corr_id      (correlation_id),
    INDEX idx_at_url          (url(255)),
    INDEX idx_at_app_created  (application_name, created_at),
    INDEX idx_at_app_status   (application_name, status_code),
    INDEX idx_at_app_error    (application_name, is_error, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Audit Spans
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_span (
    span_id               VARCHAR(64)  NOT NULL PRIMARY KEY,
    trace_id              VARCHAR(64)  NOT NULL,
    parent_span_id        VARCHAR(64),
    event_type            VARCHAR(30)  NOT NULL,
    function_type         VARCHAR(50),
    business_request_type VARCHAR(100),
    class_name            VARCHAR(300),
    package_path          VARCHAR(500),
    method_name           VARCHAR(200),
    return_type           VARCHAR(255),
    arguments_json        LONGTEXT,
    response_json         LONGTEXT,
    exception_class       VARCHAR(300),
    exception_message     TEXT,
    exception_stack_trace LONGTEXT,
    duration_ms           BIGINT,
    duration_nanos        BIGINT,

    -- Span performance enrichment
    db_query_count        INT,
    cache_hit             BOOLEAN,
    error_type            VARCHAR(100),

    created_at            DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    INDEX idx_as_trace_id    (trace_id),
    INDEX idx_as_parent_span (parent_span_id),
    INDEX idx_as_event_type  (event_type),
    INDEX idx_as_class       (class_name(255)),
    INDEX idx_as_method      (method_name),
    INDEX idx_as_func_type   (function_type),
    INDEX idx_as_created_at  (created_at),
    INDEX idx_as_error_type  (error_type),
    CONSTRAINT fk_as_trace FOREIGN KEY (trace_id) REFERENCES audit_trace(trace_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Log Import Jobs
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log_import (
    id                  VARCHAR(36)  NOT NULL PRIMARY KEY,
    application_name    VARCHAR(200),
    application_version VARCHAR(200),
    file_name           VARCHAR(500),
    file_size           BIGINT,
    status              VARCHAR(50)  NOT NULL DEFAULT 'PENDING',
    records_processed   INT          NOT NULL DEFAULT 0,
    records_skipped     INT          NOT NULL DEFAULT 0,
    error_message       TEXT,
    file_format         VARCHAR(50)  DEFAULT 'JSON_BATCH',
    created_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    started_at          DATETIME(6),
    completed_at        DATETIME(6),
    submitted_by        VARCHAR(200),
    INDEX idx_ali_status     (status),
    INDEX idx_ali_created_at (created_at),
    INDEX idx_ali_app        (application_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. Seed Data (Roles & Default Admin)
-- ─────────────────────────────────────────────────────────────────────────────

-- RBAC Roles
INSERT IGNORE INTO sys_role (role_id, role_name, description)
VALUES
    (1, 'ADMIN',    'Full access — user management, all data, all operations'),
    (2, 'VIEWER',   'Read-only access to traces, analytics, and instances'),
    (3, 'OPERATOR', 'Read all data and manage instances — cannot manage users');

-- Default Admin User (Password: Admin@12345)
INSERT INTO sys_auth_user (user_id, username, password, email, full_name, role_id, is_active, is_locked, status, created_at)
VALUES (
    1,
    'admin',
    '$2a$10$2etYldR8kyS3mXxCJr/zBOuzLU90zYFiUZ8oUnKjDInO4LPb51B/W',
    'admin@auditmesh.io',
    'AuditMesh Administrator',
    1,
    TRUE,
    FALSE,
    1,
    NOW()
)
ON DUPLICATE KEY UPDATE password = VALUES(password);
