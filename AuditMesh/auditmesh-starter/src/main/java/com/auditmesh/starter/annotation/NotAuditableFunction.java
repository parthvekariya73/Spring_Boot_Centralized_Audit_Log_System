package com.auditmesh.starter.annotation;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * AuditMesh v2 — Method-level opt-out annotation.
 *
 * <p>When a class is annotated with {@link AuditableClass}, all public methods
 * are audited by default. Placing {@code @NotAuditableFunction} on a specific
 * method explicitly excludes it from audit capture.</p>
 *
 * <p>This is functionally equivalent to the legacy {@code @IgnoreAudit} annotation
 * from the old-version writer JAR, but follows the AuditMesh v2 naming convention.</p>
 *
 * <pre>{@code
 * @AuditableClass
 * @Service
 * public class UserService {
 *
 *     public User findById(UUID id) { ... }  // audited
 *
 *     @NotAuditableFunction("Noisy helper method")
 *     private void rebuildCache() { ... }    // NOT audited
 * }
 * }</pre>
 */
@Target({ElementType.METHOD, ElementType.CONSTRUCTOR})
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface NotAuditableFunction {

    /**
     * Optional reason explaining why this method is excluded from auditing.
     * Default value attribute allowing shorthand placement: {@code @NotAuditableFunction("reason")}
     */
    String value() default "";

    /**
     * Alias for reason explaining why this method is excluded from auditing.
     */
    String reason() default "";
}
