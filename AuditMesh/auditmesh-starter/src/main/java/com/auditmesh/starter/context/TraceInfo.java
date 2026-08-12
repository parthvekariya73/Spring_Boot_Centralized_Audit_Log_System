package com.auditmesh.starter.context;

/**
 * AuditMesh v2 Trace Info — immutable snapshot of a single span's context.
 */
public class TraceInfo {

    private final String traceId;
    private final String currentSpanId;
    private final String parentSpanId;
    private final int    depth;

    public TraceInfo(String traceId, String currentSpanId, String parentSpanId, int depth) {
        this.traceId       = traceId;
        this.currentSpanId = currentSpanId;
        this.parentSpanId  = parentSpanId;
        this.depth         = depth;
    }

    public String getTraceId()       { return traceId; }
    public String getCurrentSpanId() { return currentSpanId; }
    public String getParentSpanId()  { return parentSpanId; }
    public int    getDepth()         { return depth; }
}
