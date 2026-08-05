-- AuditMesh PostgreSQL Relational Schema with Performance Indexes

CREATE TABLE IF NOT EXISTS audit_trace (
    trace_id VARCHAR(64) PRIMARY KEY,
    application_name VARCHAR(100) NOT NULL,
    instance_id VARCHAR(100) NOT NULL,
    environment VARCHAR(50) DEFAULT 'dev',
    http_method VARCHAR(10),
    url VARCHAR(500),
    client_ip VARCHAR(50),
    status_code INT,
    duration_ms BIGINT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_span (
    span_id VARCHAR(64) PRIMARY KEY,
    trace_id VARCHAR(64) NOT NULL REFERENCES audit_trace(trace_id) ON DELETE CASCADE,
    parent_span_id VARCHAR(64),
    event_type VARCHAR(30) NOT NULL,
    class_name VARCHAR(255),
    method_name VARCHAR(150),
    arguments_json TEXT,
    response_json TEXT,
    exception_class VARCHAR(255),
    exception_message TEXT,
    duration_ms BIGINT,
    duration_nanos BIGINT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS application_instance (
    instance_id VARCHAR(100) PRIMARY KEY,
    application_name VARCHAR(100) NOT NULL,
    environment VARCHAR(50) DEFAULT 'dev',
    last_heartbeat TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'ACTIVE'
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_audit_trace_app_name ON audit_trace(application_name);
CREATE INDEX IF NOT EXISTS idx_audit_trace_status ON audit_trace(status_code);
CREATE INDEX IF NOT EXISTS idx_audit_trace_created_at ON audit_trace(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_span_trace_id ON audit_span(trace_id);
CREATE INDEX IF NOT EXISTS idx_audit_span_parent_span ON audit_span(parent_span_id);
CREATE INDEX IF NOT EXISTS idx_audit_span_event_type ON audit_span(event_type);
