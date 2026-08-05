package com.auditmesh.collector.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;

import javax.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "audit_span")
public class AuditSpan {

    @Id
    @Column(name = "span_id", length = 64)
    private String spanId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trace_id", nullable = false)
    @JsonIgnore
    private AuditTrace trace;

    @Column(name = "parent_span_id", length = 64)
    private String parentSpanId;

    @Column(name = "event_type", nullable = false, length = 30)
    private String eventType;

    @Column(name = "class_name", length = 255)
    private String className;

    @Column(name = "method_name", length = 150)
    private String methodName;

    @Column(name = "arguments_json", columnDefinition = "TEXT")
    private String argumentsJson;

    @Column(name = "response_json", columnDefinition = "TEXT")
    private String responseJson;

    @Column(name = "exception_class", length = 255)
    private String exceptionClass;

    @Column(name = "exception_message", columnDefinition = "TEXT")
    private String exceptionMessage;

    @Column(name = "duration_ms")
    private Long durationMs;

    @Column(name = "duration_nanos")
    private Long durationNanos;

    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    public AuditSpan() {}

    // Getters and Setters
    public String getSpanId() { return spanId; }
    public void setSpanId(String spanId) { this.spanId = spanId; }

    public AuditTrace getTrace() { return trace; }
    public void setTrace(AuditTrace trace) { this.trace = trace; }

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

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
