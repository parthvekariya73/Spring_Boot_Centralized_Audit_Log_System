package com.auditmesh.starter.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * AuditMesh v2 Configuration Properties.
 * Prefix: {@code auditmesh.audit}
 */
@Data
@ConfigurationProperties(prefix = "auditmesh.audit")
public class AuditMeshProperties {

    // ─── Core ────────────────────────────────────────────────────────────────
    /** Enable or disable AuditMesh auditing entirely. */
    private boolean enabled = true;

    /** Logical name of this microservice (e.g. order-service). */
    private String applicationName = "auditmesh-service";

    /** Application semantic version. */
    private String applicationVersion = "1.0.0";

    /** Unique instance/node ID. Auto-generated if not configured. */
    private String instanceId = UUID.randomUUID().toString().substring(0, 8);

    /** Deployment environment label (dev, staging, prod). */
    private String environment = "dev";

    // ─── Collector / Transport ────────────────────────────────────────────────
    /** Base URL of the AuditMesh Collector service. */
    private String collectorUrl = "http://localhost:8085";

    /**
     * Transport mode: {@code HTTP} (default) or {@code KAFKA}.
     * Use KAFKA for higher-throughput, decoupled delivery.
     */
    private TransportMode transport = TransportMode.HTTP;

    /** Kafka topic name (used only when transport=KAFKA). */
    private String kafkaTopic = "auditmesh-events";

    /** Kafka bootstrap servers (used only when transport=KAFKA). */
    private String kafkaBootstrapServers = "localhost:9092";

    // ─── Ring Buffer / Queue ─────────────────────────────────────────────────
    /** Disruptor ring buffer capacity (must be a power of 2). */
    private int ringBufferSize = 16384;

    /** Max events drained per HTTP flush batch. */
    private int batchSize = 200;

    /** Interval (ms) between background flush cycles. */
    private long flushIntervalMs = 500;

    // ─── Body Capture ─────────────────────────────────────────────────────────
    /** Capture the HTTP request body. Avoid for high-throughput endpoints. */
    private boolean captureRequestBody = false;

    /** Capture the HTTP response body. Avoid for large binary responses. */
    private boolean captureResponseBody = false;

    /** Maximum request/response body size to capture (in bytes). Larger bodies are truncated. */
    private int maxBodySizeBytes = 10_240; // 10 KB

    // ─── Filtering ────────────────────────────────────────────────────────────
    /**
     * URI path prefixes to exclude from auditing.
     * Defaults include actuator, swagger, and health check paths.
     */
    private List<String> excludePatterns = new ArrayList<>(List.of(
            "/actuator", "/swagger", "/v3/api-docs", "/favicon.ico", "/health"
    ));

    // ─── Heartbeat ────────────────────────────────────────────────────────────
    /** Enable periodic heartbeat to register this instance with the collector. */
    private boolean heartbeatEnabled = true;

    /** Heartbeat interval in milliseconds. */
    private long heartbeatIntervalMs = 30000;

    /** Heartbeat interval in seconds. */
    private long heartbeatIntervalSeconds = 30;

    // ─── Transport Enum ───────────────────────────────────────────────────────
    public enum TransportMode {
        HTTP, KAFKA
    }
}

