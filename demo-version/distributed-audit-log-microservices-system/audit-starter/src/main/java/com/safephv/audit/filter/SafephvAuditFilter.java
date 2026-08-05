package com.safephv.audit.filter;

import com.safephv.audit.config.SafephvAuditProperties;
import com.safephv.audit.context.TraceContext;
import com.safephv.audit.context.TraceInfo;
import com.safephv.audit.model.AuditEvent;
import com.safephv.audit.model.EventType;
import com.safephv.audit.queue.AsyncBatchAuditPublisher;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

@Order(Ordered.HIGHEST_PRECEDENCE)
public class SafephvAuditFilter extends OncePerRequestFilter {

    private final AsyncBatchAuditPublisher publisher;
    private final SafephvAuditProperties properties;

    public SafephvAuditFilter(AsyncBatchAuditPublisher publisher, SafephvAuditProperties properties) {
        this.publisher = publisher;
        this.properties = properties;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        if (!properties.isEnabled() || isExcludedPath(request.getRequestURI())) {
            filterChain.doFilter(request, response);
            return;
        }

        String incomingTraceId = request.getHeader(TraceContext.TRACE_ID_HEADER);
        String incomingSpanId = request.getHeader(TraceContext.SPAN_ID_HEADER);

        TraceContext.initializeTrace(incomingTraceId, incomingSpanId);
        TraceInfo rootSpan = TraceContext.pushSpan();

        // Inject headers to outgoing response for tracing visibility
        response.setHeader(TraceContext.TRACE_ID_HEADER, rootSpan.getTraceId());
        response.setHeader(TraceContext.SPAN_ID_HEADER, rootSpan.getCurrentSpanId());

        long startTime = System.currentTimeMillis();

        try {
            filterChain.doFilter(request, response);
        } finally {
            long duration = System.currentTimeMillis() - startTime;

            AuditEvent event = new AuditEvent();
            event.setTraceId(rootSpan.getTraceId());
            event.setSpanId(rootSpan.getCurrentSpanId());
            event.setParentSpanId(rootSpan.getParentSpanId());
            event.setApplicationName(properties.getApplicationName());
            event.setInstanceId(properties.getInstanceId());
            event.setEnvironment(properties.getEnvironment());
            event.setEventType(EventType.HTTP_REQUEST);

            event.setHttpMethod(request.getMethod());
            event.setUrl(request.getRequestURI());
            event.setClientIp(request.getRemoteAddr());
            event.setStatusCode(response.getStatus());
            event.setDurationMs(duration);

            publisher.enqueue(event);
            TraceContext.popSpan();
            TraceContext.clear();
        }
    }

    private boolean isExcludedPath(String uri) {
        if (uri == null) return false;
        return uri.contains("/actuator") || uri.contains("/swagger") || uri.contains("/v3/api-docs") || uri.contains("/favicon.ico");
    }
}
