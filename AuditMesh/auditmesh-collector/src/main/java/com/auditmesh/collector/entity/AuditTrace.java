package com.auditmesh.collector.entity;

import javax.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "audit_trace")
public class AuditTrace {

    @Id
    @Column(name = "trace_id", length = 64)
    private String traceId;

    @Column(name = "application_name", nullable = false, length = 100)
    private String applicationName;

    @Column(name = "instance_id", nullable = false, length = 100)
    private String instanceId;

    @Column(name = "environment", length = 50)
    private String environment;

    @Column(name = "http_method", length = 10)
    private String httpMethod;

    @Column(name = "url", length = 500)
    private String url;

    @Column(name = "client_ip", length = 50)
    private String clientIp;

    @Column(name = "status_code")
    private Integer statusCode;

    @Column(name = "duration_ms")
    private Long durationMs;

    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    @OneToMany(mappedBy = "trace", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<AuditSpan> spans = new ArrayList<>();

    public AuditTrace() {}

    // Getters and Setters
    public String getTraceId() { return traceId; }
    public void setTraceId(String traceId) { this.traceId = traceId; }

    public String getApplicationName() { return applicationName; }
    public void setApplicationName(String applicationName) { this.applicationName = applicationName; }

    public String getInstanceId() { return instanceId; }
    public void setInstanceId(String instanceId) { this.instanceId = instanceId; }

    public String getEnvironment() { return environment; }
    public void setEnvironment(String environment) { this.environment = environment; }

    public String getHttpMethod() { return httpMethod; }
    public void setHttpMethod(String httpMethod) { this.httpMethod = httpMethod; }

    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }

    public String getClientIp() { return clientIp; }
    public void setClientIp(String clientIp) { this.clientIp = clientIp; }

    public Integer getStatusCode() { return statusCode; }
    public void setStatusCode(Integer statusCode) { this.statusCode = statusCode; }

    public Long getDurationMs() { return durationMs; }
    public void setDurationMs(Long durationMs) { this.durationMs = durationMs; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public List<AuditSpan> getSpans() { return spans; }
    public void setSpans(List<AuditSpan> spans) { this.spans = spans; }
}
