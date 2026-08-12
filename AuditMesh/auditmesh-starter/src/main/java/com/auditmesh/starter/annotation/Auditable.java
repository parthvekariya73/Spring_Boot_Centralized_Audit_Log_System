package com.auditmesh.starter.annotation;

import java.lang.annotation.*;

/**
 * Marks a Spring Bean class or individual method for AuditMesh tracing.
 *
 * <p>When applied to a <strong>class</strong>, all public methods are audited.
 * When applied to a <strong>method</strong>, only that method is audited.
 *
 * <p>Use {@link IgnoreAudit} to exclude specific methods within an audited class.
 *
 * <pre>
 * {@code @Auditable}
 * {@code @Service}
 * public class OrderService { ... }
 * </pre>
 */
@Target({ElementType.TYPE, ElementType.METHOD})
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface Auditable {
    /** Optional label for this auditable component. Defaults to the class/method name. */
    String value() default "";
}
