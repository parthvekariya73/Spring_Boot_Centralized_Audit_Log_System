package com.auditmesh.collector.dto;

import java.util.ArrayList;
import java.util.List;

public class SpanNodeDto {
    private String spanId;
    private String parentSpanId;
    private String eventType;
    private String className;
    private String methodName;
    private String argumentsJson;
    private String responseJson;
    private String exceptionClass;
    private String exceptionMessage;
    private Long durationMs;
    private Long durationNanos;
    private String createdAt;
    private List<SpanNodeDto> children = new ArrayList<>();

    // Getters and Setters
    public String getSpanId() { return spanId; }
    public void setSpanId(String spanId) { this.spanId = spanId; }

    public String getParentSpanId() { return parentSpanId; }
    public void setParentSpanId(String parentSpanId) { this.parentSpanId = parentSpanId; }

    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }

    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }

    public String getMethodName() { return methodName; }
    public void setMethodName(String methodName) { this.methodName = methodName; }

    public String getArgumentsJson() { return argumentsJson; }
    public void setArgumentsJson(String argumentsJson) { this.argumentsJson = argumentsJson; }

    public String getResponseJson() { return responseJson; }
    public void setResponseJson(String responseJson) { this.responseJson = responseJson; }

    public String getExceptionClass() { return exceptionClass; }
    public void setExceptionClass(String exceptionClass) { this.exceptionClass = exceptionClass; }

    public String getExceptionMessage() { return exceptionMessage; }
    public void setExceptionMessage(String exceptionMessage) { this.exceptionMessage = exceptionMessage; }

    public Long getDurationMs() { return durationMs; }
    public void setDurationMs(Long durationMs) { this.durationMs = durationMs; }

    public Long getDurationNanos() { return durationNanos; }
    public void setDurationNanos(Long durationNanos) { this.durationNanos = durationNanos; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public List<SpanNodeDto> getChildren() { return children; }
    public void setChildren(List<SpanNodeDto> children) { this.children = children; }
}
