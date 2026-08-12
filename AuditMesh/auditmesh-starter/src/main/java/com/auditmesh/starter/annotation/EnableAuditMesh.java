package com.auditmesh.starter.annotation;

import com.auditmesh.starter.config.AuditMeshAutoConfiguration;
import org.springframework.context.annotation.Import;

import java.lang.annotation.*;

/**
 * AuditMesh v2 — Explicitly enables AuditMesh distributed audit tracing & auto-configuration.
 *
 * <p>Usage on Spring Boot main class or configuration class:
 * <pre>{@code
 * @SpringBootApplication
 * @EnableAuditMesh
 * public class Application {
 *     public static void main(String[] args) {
 *         SpringApplication.run(Application.class, args);
 *     }
 * }
 * }</pre>
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Import(AuditMeshAutoConfiguration.class)
public @interface EnableAuditMesh {
}
