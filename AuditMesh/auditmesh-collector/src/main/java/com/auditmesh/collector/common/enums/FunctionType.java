package com.auditmesh.collector.common.enums;

/**
 * AuditMesh v2 — Function (layer) type where the span was captured.
 */
public enum FunctionType {
    CONTROLLER,
    SERVICE,
    REPOSITORY,
    COMPONENT,
    FILTER,
    SCHEDULER,
    KAFKA_CONSUMER,
    KAFKA_PRODUCER
}
