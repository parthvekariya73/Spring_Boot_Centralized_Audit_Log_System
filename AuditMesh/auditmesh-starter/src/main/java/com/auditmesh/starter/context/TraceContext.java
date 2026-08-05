package com.auditmesh.starter.context;

import org.slf4j.MDC;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.UUID;

/**
 * Thread-safe context for managing distributed TraceId and hierarchical SpanIds in AuditMesh.
 */
public class TraceContext {

    public static final String TRACE_ID_HEADER = "X-AuditMesh-Trace-Id";
    public static final String SPAN_ID_HEADER = "X-AuditMesh-Span-Id";
    public static final String MDC_TRACE_ID = "traceId";
    public static final String MDC_SPAN_ID = "spanId";

    private static final ThreadLocal<String> TRACE_ID = new ThreadLocal<>();
    private static final ThreadLocal<Deque<String>> SPAN_STACK = ThreadLocal.withInitial(ArrayDeque::new);

    public static void initializeTrace(String incomingTraceId, String incomingSpanId) {
        String traceId = (incomingTraceId != null && !incomingTraceId.trim().isEmpty())
                ? incomingTraceId : generateId();
        TRACE_ID.set(traceId);
        MDC.put(MDC_TRACE_ID, traceId);

        SPAN_STACK.get().clear();
        if (incomingSpanId != null && !incomingSpanId.trim().isEmpty()) {
            SPAN_STACK.get().push(incomingSpanId);
        }
    }

    public static String getTraceId() {
        String id = TRACE_ID.get();
        if (id == null) {
            id = generateId();
            TRACE_ID.set(id);
            MDC.put(MDC_TRACE_ID, id);
        }
        return id;
    }

    public static TraceInfo pushSpan() {
        String traceId = getTraceId();
        Deque<String> stack = SPAN_STACK.get();
        String parentSpanId = stack.peek(); // Null if root span
        String currentSpanId = generateId();
        stack.push(currentSpanId);

        MDC.put(MDC_SPAN_ID, currentSpanId);
        return new TraceInfo(traceId, currentSpanId, parentSpanId);
    }

    public static void popSpan() {
        Deque<String> stack = SPAN_STACK.get();
        if (!stack.isEmpty()) {
            stack.pop();
        }
        if (!stack.isEmpty()) {
            MDC.put(MDC_SPAN_ID, stack.peek());
        } else {
            MDC.remove(MDC_SPAN_ID);
        }
    }

    public static String getCurrentSpanId() {
        return SPAN_STACK.get().peek();
    }

    public static void clear() {
        TRACE_ID.remove();
        SPAN_STACK.get().clear();
        SPAN_STACK.remove();
        MDC.remove(MDC_TRACE_ID);
        MDC.remove(MDC_SPAN_ID);
    }

    private static String generateId() {
        return UUID.randomUUID().toString().replace("-", "");
    }
}
