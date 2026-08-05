package com.auditmesh.starter.context;

public class TraceInfo {
    private final String traceId;
    private final String currentSpanId;
    private final String parentSpanId;

    public TraceInfo(String traceId, String currentSpanId, String parentSpanId) {
        this.traceId = traceId;
        this.currentSpanId = currentSpanId;
        this.parentSpanId = parentSpanId;
    }

    public String getTraceId() {
        return traceId;
    }

    public String getCurrentSpanId() {
        return currentSpanId;
    }

    public String getParentSpanId() {
        return parentSpanId;
    }
}
