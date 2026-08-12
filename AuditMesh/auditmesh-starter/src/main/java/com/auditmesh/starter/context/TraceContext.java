package com.auditmesh.starter.context;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.UUID;

/**
 * AuditMesh v2 Trace Context — thread-local distributed trace state.
 *
 * <p>Manages a stack of {@link TraceInfo} spans per request thread.
 * The root span is created by {@link com.auditmesh.starter.filter.AuditMeshFilter}
 * when a new HTTP request arrives. Each method intercepted by the AOP aspect
 * pushes a child span and pops it when done.
 *
 * <p>Also supports W3C Trace Context propagation via {@code X-AuditMesh-Trace-Id}
 * and {@code X-AuditMesh-Span-Id} headers for cross-service distributed tracing.
 */
public class TraceContext {

    public static final String TRACE_ID_HEADER = "X-AuditMesh-Trace-Id";
    public static final String SPAN_ID_HEADER   = "X-AuditMesh-Span-Id";

    /** Thread-local stack of spans for the current request. */
    private static final ThreadLocal<Deque<TraceInfo>> SPAN_STACK =
            ThreadLocal.withInitial(ArrayDeque::new);

    /** Thread-local root trace ID for the current request. */
    private static final ThreadLocal<String> TRACE_ID = new ThreadLocal<>();

    private TraceContext() {}

    /**
     * Initialize a new trace for an incoming request.
     * If an incomingTraceId is provided (from upstream service), it is used;
     * otherwise a new UUID is generated.
     */
    public static void initializeTrace(String incomingTraceId, String incomingSpanId) {
        TRACE_ID.set(incomingTraceId != null ? incomingTraceId : newId());
        SPAN_STACK.get().clear();
    }

    /**
     * Push a new child span onto the stack.
     * @return the newly created span info
     */
    public static TraceInfo pushSpan() {
        Deque<TraceInfo> stack = SPAN_STACK.get();
        String traceId   = TRACE_ID.get() != null ? TRACE_ID.get() : newId();
        String parentId  = stack.isEmpty() ? null : stack.peek().getCurrentSpanId();
        int    depth     = stack.size();
        TraceInfo span   = new TraceInfo(traceId, newId(), parentId, depth);
        stack.push(span);
        return span;
    }

    /** Pop the current span off the stack. */
    public static void popSpan() {
        Deque<TraceInfo> stack = SPAN_STACK.get();
        if (!stack.isEmpty()) {
            stack.pop();
        }
    }

    /** @return the current (innermost) span, or null if no trace is active. */
    public static TraceInfo currentSpan() {
        Deque<TraceInfo> stack = SPAN_STACK.get();
        return stack.isEmpty() ? null : stack.peek();
    }

    /** Clear all trace state for the current thread. Call at the end of each request. */
    public static void clear() {
        SPAN_STACK.get().clear();
        TRACE_ID.remove();
    }

    private static String newId() {
        return UUID.randomUUID().toString().replace("-", "");
    }
}
