package com.auditmesh.starter.filter;

import com.auditmesh.starter.config.AuditMeshProperties;
import com.auditmesh.starter.context.TraceContext;
import com.auditmesh.starter.context.TraceInfo;
import com.auditmesh.starter.model.AuditEvent;
import com.auditmesh.starter.model.EventType;
import com.auditmesh.starter.queue.AsyncBatchAuditPublisher;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingRequestWrapper;
import org.springframework.web.util.ContentCachingResponseWrapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * AuditMesh v2 HTTP Filter.
 *
 * <p>Intercepts every incoming HTTP request to:
 * <ul>
 *   <li>Initialize/propagate the W3C {@code traceparent} header for distributed tracing</li>
 *   <li>Optionally capture request body and response body</li>
 *   <li>Capture User-Agent, Referer, X-Forwarded-For headers</li>
 *   <li>Record HTTP method, URL, status code, and duration as an {@link AuditEvent}</li>
 * </ul>
 */
@Order(Ordered.HIGHEST_PRECEDENCE)
public class AuditMeshFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(AuditMeshFilter.class);

    private final AsyncBatchAuditPublisher publisher;
    private final AuditMeshProperties properties;

    public AuditMeshFilter(AsyncBatchAuditPublisher publisher, AuditMeshProperties properties) {
        this.publisher = publisher;
        this.properties = properties;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        if (!properties.isEnabled() || isExcludedPath(request.getRequestURI())) {
            filterChain.doFilter(request, response);
            return;
        }

        // Optionally wrap for body capture
        ContentCachingRequestWrapper requestWrapper = properties.isCaptureRequestBody()
                ? new ContentCachingRequestWrapper(request, properties.getMaxBodySizeBytes())
                : null;
        ContentCachingResponseWrapper responseWrapper = new ContentCachingResponseWrapper(response);

        HttpServletRequest effectiveRequest = requestWrapper != null ? requestWrapper : request;

        // ── Trace Propagation ───────────────────────────────────────────────
        String incomingTraceId = request.getHeader(TraceContext.TRACE_ID_HEADER);
        String incomingSpanId  = request.getHeader(TraceContext.SPAN_ID_HEADER);
        TraceContext.initializeTrace(incomingTraceId, incomingSpanId);
        TraceInfo rootSpan = TraceContext.pushSpan();

        // Propagate trace IDs in response headers for downstream visibility
        response.setHeader(TraceContext.TRACE_ID_HEADER, rootSpan.getTraceId());
        response.setHeader(TraceContext.SPAN_ID_HEADER, rootSpan.getCurrentSpanId());

        long startTime = System.currentTimeMillis();

        try {
            filterChain.doFilter(effectiveRequest, responseWrapper);
        } finally {
            long duration = System.currentTimeMillis() - startTime;

            AuditEvent event = new AuditEvent();
            event.setTraceId(rootSpan.getTraceId());
            event.setSpanId(rootSpan.getCurrentSpanId());
            event.setParentSpanId(rootSpan.getParentSpanId());
            event.setApplicationName(properties.getApplicationName());
            event.setApplicationVersion(properties.getApplicationVersion());
            event.setInstanceId(properties.getInstanceId());
            event.setEnvironment(properties.getEnvironment());
            event.setEventType(EventType.HTTP_REQUEST);

            event.setHttpMethod(request.getMethod());
            event.setUrl(request.getRequestURI());
            event.setClientIp(resolveClientIp(request));
            event.setUserAgent(request.getHeader("User-Agent"));
            event.setReferer(request.getHeader("Referer"));
            event.setStatusCode(responseWrapper.getStatus());
            event.setDurationMs(duration);

            // Optional body capture
            if (properties.isCaptureRequestBody() && requestWrapper != null) {
                byte[] body = requestWrapper.getContentAsByteArray();
                if (body.length > 0) {
                    String bodyStr = new String(body, StandardCharsets.UTF_8);
                    event.setRequestBody(truncate(bodyStr, properties.getMaxBodySizeBytes()));
                }
            }
            if (properties.isCaptureResponseBody()) {
                byte[] body = responseWrapper.getContentAsByteArray();
                if (body.length > 0) {
                    String bodyStr = new String(body, StandardCharsets.UTF_8);
                    event.setResponseBody(truncate(bodyStr, properties.getMaxBodySizeBytes()));
                }
            }

            publisher.enqueue(event);
            TraceContext.popSpan();
            TraceContext.clear();

            // Always copy response body back to original response
            responseWrapper.copyBodyToResponse();
        }
    }

    /**
     * Resolve the real client IP accounting for reverse proxies.
     */
    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        return realIp != null ? realIp : request.getRemoteAddr();
    }

    private String truncate(String value, int maxBytes) {
        if (value == null) return null;
        return value.length() > maxBytes ? value.substring(0, maxBytes) + "...[truncated]" : value;
    }

    private boolean isExcludedPath(String uri) {
        if (uri == null) return false;
        return properties.getExcludePatterns().stream().anyMatch(uri::startsWith);
    }
}
