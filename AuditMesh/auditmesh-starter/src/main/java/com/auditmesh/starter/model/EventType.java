package com.auditmesh.starter.model;

/**
 * AuditMesh v2 Event Types.
 * Combines all event types from old-version (HTTP, Function, Business) and AuditMesh v1.
 */
public enum EventType {

    /** Root HTTP request/response span. */
    HTTP_REQUEST,

    /** A Spring method/function execution span (controller, service, repository, etc.). */
    METHOD_EXECUTION,

    /** An exception thrown during method execution. */
    EXCEPTION,

    /** A business logic request marker (from old-version BusinessRequest concept). */
    BUSINESS_REQUEST,

    /** A top-level business operation entry point (tagged via @BusinessRequest annotation). */
    BUSINESS_OPERATION,

    /** An instance heartbeat event (used for health registration). */
    HEARTBEAT
}
