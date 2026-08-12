package com.auditmesh.starter.annotation;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * AuditMesh v2 — Class-level audit annotation.
 *
 * <p>When placed on a class, every public method in that class is automatically
 * audited as if each method were individually annotated with {@link Auditable}.
 * Individual methods can opt-out using {@link NotAuditableFunction}.</p>
 *
 * <pre>{@code
 * @AuditableClass(functionType = FunctionType.SERVICE)
 * @Service
 * public class OrderService {
 *     // All public methods are audited automatically
 *
 *     @NotAuditableFunction  // opt-out this method
 *     public void internalHelper() { ... }
 * }
 * }</pre>
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface AuditableClass {

    /**
     * Human-readable label for this class's audit entries.
     * Defaults to the simple class name if left empty.
     */
    String value() default "";

    /**
     * The functional layer of this class (SERVICE, REPOSITORY, CONTROLLER, etc.).
     */
    FunctionType functionType() default FunctionType.SERVICE;

    /**
     * Optional business context / domain area tag.
     * Example: "ORDER_MANAGEMENT", "PAYMENT"
     */
    String businessContext() default "";

    /**
     * Whether to capture method arguments in the audit span.
     * Can be overridden per-method via {@link Auditable#captureArgs()}.
     */
    boolean captureArgs() default true;

    /**
     * Whether to capture the return value in the audit span.
     */
    boolean captureResult() default false;
}
