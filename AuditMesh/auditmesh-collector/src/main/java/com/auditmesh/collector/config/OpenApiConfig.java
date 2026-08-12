package com.auditmesh.collector.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * AuditMesh v2 — OpenAPI 3 configuration for Swagger UI.
 * Accessible at: http://localhost:8085/swagger-ui.html
 */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI auditMeshOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("AuditMesh v2 — Collector API")
                        .description("High-Performance Distributed Audit Logging, Tracing & Analytics Platform")
                        .version("v2.0.0")
                        .license(new License().name("MIT").url("https://opensource.org/licenses/MIT")));
    }
}
