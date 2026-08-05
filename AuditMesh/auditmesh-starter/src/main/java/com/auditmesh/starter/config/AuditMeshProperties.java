package com.auditmesh.starter.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.UUID;

@ConfigurationProperties(prefix = "auditmesh.audit")
public class AuditMeshProperties {

    private boolean enabled = true;
    private String applicationName = "auditmesh-service";
    private String instanceId = UUID.randomUUID().toString().substring(0, 8);
    private String environment = "dev";
    private String collectorUrl = "http://localhost:8085";

    private int queueCapacity = 10000;
    private int batchSize = 100;
    private long flushIntervalMs = 500;

    // Getters and Setters
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }

    public String getApplicationName() { return applicationName; }
    public void setApplicationName(String applicationName) { this.applicationName = applicationName; }

    public String getInstanceId() { return instanceId; }
    public void setInstanceId(String instanceId) { this.instanceId = instanceId; }

    public String getEnvironment() { return environment; }
    public void setEnvironment(String environment) { this.environment = environment; }

    public String getCollectorUrl() { return collectorUrl; }
    public void setCollectorUrl(String collectorUrl) { this.collectorUrl = collectorUrl; }

    public int getQueueCapacity() { return queueCapacity; }
    public void setQueueCapacity(int queueCapacity) { this.queueCapacity = queueCapacity; }

    public int getBatchSize() { return batchSize; }
    public void setBatchSize(int batchSize) { this.batchSize = batchSize; }

    public long getFlushIntervalMs() { return flushIntervalMs; }
    public void setFlushIntervalMs(long flushIntervalMs) { this.flushIntervalMs = flushIntervalMs; }
}
