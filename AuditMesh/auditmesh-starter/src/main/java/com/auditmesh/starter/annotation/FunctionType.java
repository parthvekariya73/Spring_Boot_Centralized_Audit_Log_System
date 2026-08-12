package com.auditmesh.starter.annotation;

/**
 * AuditMesh v2 — Defines the architectural layer of an audited class or method.
 *
 * <p>Used with {@link AuditableClass} and {@link Auditable} to tag the functional
 * role of the intercepted code for filtering and grouping in the dashboard.</p>
 */
public enum FunctionType {

    /** REST/MVC controller — HTTP request entry point */
    CONTROLLER,

    /** Business logic / application service layer */
    SERVICE,

    /** Data access / persistence layer (JPA, JDBC, etc.) */
    REPOSITORY,

    /** External integration — REST client, gRPC stub, messaging producer */
    INTEGRATION,

    /** Background job / scheduler / batch processor */
    SCHEDULER,

    /** Security / authentication / authorization component */
    SECURITY,

    /** Cache manager / cache interceptor */
    CACHE,

    /** Message listener / Kafka consumer / JMS listener */
    LISTENER,

    /** General utility / helper component */
    COMPONENT,

    /** Unknown or unclassified — used as fallback */
    UNKNOWN
}
