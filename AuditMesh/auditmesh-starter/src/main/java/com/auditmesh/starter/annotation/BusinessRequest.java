package com.auditmesh.starter.annotation;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * AuditMesh v2 — Business-level audit marker (ported from old-version writer JAR).
 *
 * <p>Marks a method as a top-level business operation entry point. When applied,
 * the audit span is tagged as a {@code BUSINESS} type and the
 * {@code businessRequestType} field is set to the provided value.
 * This enables grouping of multiple HTTP/function spans under a single
 * business transaction in the Trace Waterfall view.</p>
 *
 * <pre>{@code
 * @BusinessRequest("PLACE_ORDER")
 * @Transactional
 * public OrderResult placeOrder(OrderRequest request) {
 *     // inventory, payment, notification spans grouped under PLACE_ORDER
 * }
 * }</pre>
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface BusinessRequest {

    /**
     * The business operation identifier.
     * Example: "PLACE_ORDER", "PROCESS_PAYMENT", "USER_REGISTRATION"
     */
    String value();

    /**
     * Optional human-readable description of this business operation.
     */
    String description() default "";

    /**
     * Whether to capture method arguments in the audit span.
     */
    boolean captureArgs() default true;
}
