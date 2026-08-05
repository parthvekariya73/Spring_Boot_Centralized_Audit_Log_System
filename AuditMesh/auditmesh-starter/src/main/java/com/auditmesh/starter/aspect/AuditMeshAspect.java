package com.auditmesh.starter.aspect;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.auditmesh.starter.annotation.Auditable;
import com.auditmesh.starter.annotation.IgnoreAudit;
import com.auditmesh.starter.config.AuditMeshProperties;
import com.auditmesh.starter.context.TraceContext;
import com.auditmesh.starter.context.TraceInfo;
import com.auditmesh.starter.model.AuditEvent;
import com.auditmesh.starter.model.EventType;
import com.auditmesh.starter.queue.AsyncBatchAuditPublisher;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.lang.reflect.Method;

@Aspect
public class AuditMeshAspect {

    private static final Logger log = LoggerFactory.getLogger(AuditMeshAspect.class);
    private final AsyncBatchAuditPublisher publisher;
    private final AuditMeshProperties properties;
    private final ObjectMapper objectMapper;

    public AuditMeshAspect(AsyncBatchAuditPublisher publisher, AuditMeshProperties properties) {
        this.publisher = publisher;
        this.properties = properties;
        this.objectMapper = new ObjectMapper();
    }

    @Around("@within(com.auditmesh.starter.annotation.Auditable) || @annotation(com.auditmesh.starter.annotation.Auditable)")
    public Object auditMethod(ProceedingJoinPoint joinPoint) throws Throwable {
        if (!properties.isEnabled()) {
            return joinPoint.proceed();
        }

        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();

        if (method.isAnnotationPresent(IgnoreAudit.class)) {
            return joinPoint.proceed();
        }

        TraceInfo span = TraceContext.pushSpan();
        long startTimeNanos = System.nanoTime();
        long startTimeMs = System.currentTimeMillis();

        AuditEvent event = new AuditEvent();
        event.setTraceId(span.getTraceId());
        event.setSpanId(span.getCurrentSpanId());
        event.setParentSpanId(span.getParentSpanId());
        event.setApplicationName(properties.getApplicationName());
        event.setInstanceId(properties.getInstanceId());
        event.setEnvironment(properties.getEnvironment());
        event.setEventType(EventType.METHOD_EXECUTION);
        event.setClassName(signature.getDeclaringTypeName());
        event.setMethodName(signature.getName());

        // Capture arguments safely
        try {
            if (joinPoint.getArgs() != null && joinPoint.getArgs().length > 0) {
                event.setArgumentsJson(objectMapper.writeValueAsString(joinPoint.getArgs()));
            }
        } catch (Exception e) {
            event.setArgumentsJson("[Unserializable Argument]");
        }

        Object result = null;
        try {
            result = joinPoint.proceed();
            try {
                if (result != null) {
                    event.setResponseJson(objectMapper.writeValueAsString(result));
                }
            } catch (Exception e) {
                event.setResponseJson("[Unserializable Return Value]");
            }
            return result;
        } catch (Throwable t) {
            event.setEventType(EventType.EXCEPTION);
            event.setExceptionClass(t.getClass().getName());
            event.setExceptionMessage(t.getMessage());
            throw t;
        } finally {
            long durationNanos = System.nanoTime() - startTimeNanos;
            long durationMs = System.currentTimeMillis() - startTimeMs;
            event.setDurationNanos(durationNanos);
            event.setDurationMs(durationMs);

            publisher.enqueue(event);
            TraceContext.popSpan();
        }
    }
}
