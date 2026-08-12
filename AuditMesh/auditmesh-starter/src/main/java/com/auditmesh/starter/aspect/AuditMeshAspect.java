package com.auditmesh.starter.aspect;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.auditmesh.starter.annotation.Auditable;
import com.auditmesh.starter.annotation.AuditableClass;
import com.auditmesh.starter.annotation.BusinessRequest;
import com.auditmesh.starter.annotation.FunctionType;
import com.auditmesh.starter.annotation.IgnoreAudit;
import com.auditmesh.starter.annotation.NotAuditableFunction;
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
import java.lang.annotation.Annotation;
import java.lang.reflect.Method;
import java.util.logging.Logger;

/**
 * AuditMesh v2 AOP Aspect.
 *
 * <p>Intercepts methods annotated with {@link Auditable} / {@link AuditableClass}
 * and records execution spans. Supports class-level audit with method-level opt-out
 * via {@link NotAuditableFunction} (or legacy {@link IgnoreAudit}).
 *
 * <p>Features:
 * <ul>
 *   <li>Class-level audit via {@code @AuditableClass} with method opt-out</li>
 *   <li>{@code @BusinessRequest} marker for business transaction grouping</li>
 *   <li>Captures method arguments and return value (JSON-serialized)</li>
 *   <li>Tracks execution duration in both ms and nanos</li>
 *   <li>Records exception class and message on failure</li>
 *   <li>Propagates the current trace context (spanId/parentSpanId)</li>
 *   <li>Stack depth limit (default 50) to prevent runaway recursion</li>
 *   <li>FunctionType resolved from annotation or class-name heuristic</li>
 * </ul>
 */
@Aspect
public class AuditMeshAspect {

    private static final Logger log = Logger.getLogger(AuditMeshAspect.class.getName());
    private static final int MAX_STACK_DEPTH = 50;

    private final AsyncBatchAuditPublisher publisher;
    private final AuditMeshProperties properties;
    private final ObjectMapper objectMapper;

    public AuditMeshAspect(AsyncBatchAuditPublisher publisher, AuditMeshProperties properties) {
        this.publisher = publisher;
        this.properties = properties;
        this.objectMapper = new ObjectMapper()
                .registerModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
    }

    // ─── Pointcut: @Auditable on class or method ───────────────────────────────
    @Around("@within(com.auditmesh.starter.annotation.Auditable) || @annotation(com.auditmesh.starter.annotation.Auditable)")
    public Object auditMethod(ProceedingJoinPoint joinPoint) throws Throwable {
        if (!properties.isEnabled()) {
            return joinPoint.proceed();
        }

        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();

        // Skip @IgnoreAudit methods (legacy support)
        if (method.isAnnotationPresent(IgnoreAudit.class)) {
            return joinPoint.proceed();
        }

        // Skip @NotAuditableFunction methods
        if (method.isAnnotationPresent(NotAuditableFunction.class)) {
            return joinPoint.proceed();
        }

        return executeAudit(joinPoint, signature, method, null);
    }

    // ─── Pointcut: @AuditableClass on type ────────────────────────────────────
    @Around("@within(com.auditmesh.starter.annotation.AuditableClass) && !@within(com.auditmesh.starter.annotation.Auditable)")
    public Object auditClassMethod(ProceedingJoinPoint joinPoint) throws Throwable {
        if (!properties.isEnabled()) {
            return joinPoint.proceed();
        }

        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();

        // Method-level opt-out: @NotAuditableFunction or @IgnoreAudit
        if (method.isAnnotationPresent(NotAuditableFunction.class)
                || method.isAnnotationPresent(IgnoreAudit.class)) {
            return joinPoint.proceed();
        }

        // Resolve @AuditableClass from the declaring class
        Annotation rawAnnotation = signature.getDeclaringType().getAnnotation(AuditableClass.class);
        AuditableClass classAnnotation = (rawAnnotation instanceof AuditableClass ac) ? ac : null;

        return executeAudit(joinPoint, signature, method, classAnnotation);
    }

    // ─── Pointcut: @BusinessRequest on method ─────────────────────────────────
    @Around("@annotation(com.auditmesh.starter.annotation.BusinessRequest)")
    public Object auditBusinessRequest(ProceedingJoinPoint joinPoint) throws Throwable {
        if (!properties.isEnabled()) {
            return joinPoint.proceed();
        }

        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();
        BusinessRequest businessRequest = method.getAnnotation(BusinessRequest.class);

        return executeAuditWithBusinessContext(joinPoint, signature, method, businessRequest);
    }

    // ─── Core audit logic ──────────────────────────────────────────────────────

    private Object executeAudit(ProceedingJoinPoint joinPoint,
                                MethodSignature signature,
                                Method method,
                                AuditableClass classAnnotation) throws Throwable {
        // Depth guard
        TraceInfo span = TraceContext.currentSpan();
        if (span != null && span.getDepth() >= MAX_STACK_DEPTH) {
            return joinPoint.proceed();
        }

        TraceInfo methodSpan = TraceContext.pushSpan();
        long startTimeNanos = System.nanoTime();
        long startTimeMs    = System.currentTimeMillis();

        AuditEvent event = buildBaseEvent(methodSpan, signature);
        event.setEventType(EventType.METHOD_EXECUTION);

        // Resolve FunctionType — annotation wins over heuristic
        if (classAnnotation != null && classAnnotation.functionType() != FunctionType.UNKNOWN) {
            event.setFunctionType(classAnnotation.functionType().name());
            if (!classAnnotation.businessContext().isEmpty()) {
                event.setBusinessRequestType(classAnnotation.businessContext());
            }
        } else {
            event.setFunctionType(resolveFunctionTypeHeuristic(signature));
        }

        // Capture arguments
        boolean captureArgs = classAnnotation == null || classAnnotation.captureArgs();
        if (captureArgs) {
            captureArguments(joinPoint, event);
        }

        return proceedAndFinalize(joinPoint, event, methodSpan, startTimeNanos, startTimeMs);
    }

    private Object executeAuditWithBusinessContext(ProceedingJoinPoint joinPoint,
                                                   MethodSignature signature,
                                                   Method method,
                                                   BusinessRequest businessRequest) throws Throwable {
        // Depth guard
        TraceInfo span = TraceContext.currentSpan();
        if (span != null && span.getDepth() >= MAX_STACK_DEPTH) {
            return joinPoint.proceed();
        }

        TraceInfo methodSpan = TraceContext.pushSpan();
        long startTimeNanos = System.nanoTime();
        long startTimeMs    = System.currentTimeMillis();

        AuditEvent event = buildBaseEvent(methodSpan, signature);
        event.setEventType(EventType.BUSINESS_OPERATION);
        event.setFunctionType(FunctionType.SERVICE.name());
        event.setBusinessRequestType(businessRequest.value());

        if (businessRequest.captureArgs()) {
            captureArguments(joinPoint, event);
        }

        return proceedAndFinalize(joinPoint, event, methodSpan, startTimeNanos, startTimeMs);
    }

    // ─── Helpers ───────────────────────────────────────────────────────────────

    private AuditEvent buildBaseEvent(TraceInfo methodSpan, MethodSignature signature) {
        AuditEvent event = new AuditEvent();
        event.setTraceId(methodSpan.getTraceId());
        event.setSpanId(methodSpan.getCurrentSpanId());
        event.setParentSpanId(methodSpan.getParentSpanId());
        event.setApplicationName(properties.getApplicationName());
        event.setApplicationVersion(properties.getApplicationVersion());
        event.setInstanceId(properties.getInstanceId());
        event.setEnvironment(properties.getEnvironment());
        event.setClassName(signature.getDeclaringTypeName());
        event.setMethodName(signature.getName());
        event.setPackagePath(signature.getDeclaringType().getPackageName());
        event.setReturnType(signature.getReturnType().getSimpleName());
        return event;
    }

    private void captureArguments(ProceedingJoinPoint joinPoint, AuditEvent event) {
        try {
            if (joinPoint.getArgs() != null && joinPoint.getArgs().length > 0) {
                event.setArgumentsJson(objectMapper.writeValueAsString(joinPoint.getArgs()));
            }
        } catch (Exception e) {
            event.setArgumentsJson("[Unserializable Arguments]");
        }
    }

    private Object proceedAndFinalize(ProceedingJoinPoint joinPoint,
                                      AuditEvent event,
                                      TraceInfo methodSpan,
                                      long startTimeNanos,
                                      long startTimeMs) throws Throwable {
        try {
            Object result = joinPoint.proceed();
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
            StackTraceElement[] stack = t.getStackTrace();
            if (stack != null && stack.length > 0) {
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < Math.min(5, stack.length); i++) {
                    sb.append(stack[i]).append("\n");
                }
                event.setExceptionStackTrace(sb.toString());
            }
            throw t;
        } finally {
            event.setDurationNanos(System.nanoTime() - startTimeNanos);
            event.setDurationMs(System.currentTimeMillis() - startTimeMs);
            publisher.enqueue(event);
            TraceContext.popSpan();
        }
    }

    private String resolveFunctionTypeHeuristic(MethodSignature signature) {
        String simpleName = signature.getDeclaringType().getSimpleName().toLowerCase();
        if (simpleName.contains("controller"))                        return FunctionType.CONTROLLER.name();
        if (simpleName.contains("service"))                           return FunctionType.SERVICE.name();
        if (simpleName.contains("repository") || simpleName.contains("dao")) return FunctionType.REPOSITORY.name();
        if (simpleName.contains("listener") || simpleName.contains("consumer")) return FunctionType.LISTENER.name();
        if (simpleName.contains("scheduler") || simpleName.contains("job"))   return FunctionType.SCHEDULER.name();
        if (simpleName.contains("client") || simpleName.contains("adapter"))  return FunctionType.INTEGRATION.name();
        return FunctionType.COMPONENT.name();
    }
}
