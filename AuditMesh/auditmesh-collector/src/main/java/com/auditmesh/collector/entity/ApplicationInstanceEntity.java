package com.auditmesh.collector.entity;

import javax.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "application_instance")
public class ApplicationInstanceEntity {

    @Id
    @Column(name = "instance_id", length = 100)
    private String instanceId;

    @Column(name = "application_name", nullable = false, length = 100)
    private String applicationName;

    @Column(name = "environment", length = 50)
    private String environment;

    @Column(name = "last_heartbeat")
    private Instant lastHeartbeat = Instant.now();

    @Column(name = "status", length = 20)
    private String status = "ACTIVE";

    public ApplicationInstanceEntity() {}

    public ApplicationInstanceEntity(String instanceId, String applicationName, String environment) {
        this.instanceId = instanceId;
        this.applicationName = applicationName;
        this.environment = environment;
        this.lastHeartbeat = Instant.now();
        this.status = "ACTIVE";
    }

    // Getters and Setters
    public String getInstanceId() { return instanceId; }
    public void setInstanceId(String instanceId) { this.instanceId = instanceId; }

    public String getApplicationName() { return applicationName; }
    public void setApplicationName(String applicationName) { this.applicationName = applicationName; }

    public String getEnvironment() { return environment; }
    public void setEnvironment(String environment) { this.environment = environment; }

    public Instant getLastHeartbeat() { return lastHeartbeat; }
    public void setLastHeartbeat(Instant lastHeartbeat) { this.lastHeartbeat = lastHeartbeat; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
