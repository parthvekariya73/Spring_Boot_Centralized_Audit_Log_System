package com.auditmesh.collector.common.enums;

/**
 * AuditMesh v2 — Audit event types (what triggered the span).
 */
public enum EventType {
    HTTP_REQUEST,
    HEARTBEAT,
    SCHEDULED_TASK,
    MESSAGE_CONSUMER,
    INTERNAL
}
