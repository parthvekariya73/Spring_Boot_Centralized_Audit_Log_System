package com.auditmesh.collector;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * AuditMesh v2 Collector — Central Audit Logging, Tracing & Analytics Service.
 */
@SpringBootApplication
@EnableScheduling
public class AuditMeshCollectorApplication {
    public static void main(String[] args) {
        SpringApplication.run(AuditMeshCollectorApplication.class, args);
    }
}
