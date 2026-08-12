package com.auditmesh.starter.annotation;

import java.lang.annotation.*;

/**
 * Excludes a specific method from AuditMesh tracing even when the enclosing class
 * is annotated with {@link Auditable}.
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface IgnoreAudit {}
