package com.auditmesh.collector.dto;

import java.util.ArrayList;
import java.util.List;

public class TraceTreeDto {
    private String traceId;
    private String applicationName;
    private String instanceId;
    private String environment;
    private String httpMethod;
    private String url;
    private String clientIp;
    private Integer statusCode;
    private Long durationMs;
    private String createdAt;

    private List<SpanNodeDto> rootSpans = new ArrayList<>();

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

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public List<SpanNodeDto> getRootSpans() { return rootSpans; }
    public void setRootSpans(List<SpanNodeDto> rootSpans) { this.rootSpans = rootSpans; }
}
