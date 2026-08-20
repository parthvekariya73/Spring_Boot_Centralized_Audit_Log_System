package com.topiapi.safephv.common.audit.aspact;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.topiapi.safephv.common.audit.annotation.AuditLog;
import com.topiapi.safephv.common.audit.enums.AuditActionEnum;
import com.topiapi.safephv.common.audit.publicher.AuditPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.stereotype.Component;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class AuditAspect {

    private final AuditPublisher auditPublisher;
    private final ObjectMapper objectMapper;

    private static final Set<String> IGNORED_FIELDS = Set.of(
            "updatedat", "updatedby", "createdat", "createdby",
            "deletedat", "deletedby", "audittrackerid"
    );

    private static final List<String> FETCH_METHOD_CANDIDATES = List.of(
            "findEntityById", "findById", "getById", "findByUuid", "getByUuid"
    );

    private final ConcurrentHashMap<String, StaticAuditConfig> configCache = new ConcurrentHashMap<>();

    // ═════════════════════════════════════════════════════════════════════
    // MAIN INTERCEPTOR
    // ═════════════════════════════════════════════════════════════════════

    @Around("@annotation(auditLog)")
    public Object auditMethod(ProceedingJoinPoint pjp, AuditLog auditLog) throws Throwable {
        MethodSignature sig = (MethodSignature) pjp.getSignature();
        String[] paramNames = sig.getParameterNames();
        Object[] paramValues = pjp.getArgs();
        String className = pjp.getTarget().getClass().getSimpleName();
        String methodName = sig.getName();

        Map<String, Object> paramMap = buildParamMap(paramNames, paramValues);
        String cacheKey = pjp.getTarget().getClass().getName() + "#" + methodName;
        StaticAuditConfig staticCfg = configCache.computeIfAbsent(
                cacheKey, k -> resolveStaticConfig(auditLog, pjp, paramNames));
        JsonNode oldSnapshot = null;
        if (staticCfg.captureOldData && staticCfg.fetchMethod != null) {
            Object oldRaw = fetchEntityState(pjp, staticCfg, paramMap);
            if (oldRaw != null) oldSnapshot = objectMapper.valueToTree(oldRaw);
        }
        short statusId = 1;
        Object result;
        try {
            result = pjp.proceed();
        } catch (Throwable ex) {
            statusId = 0;
            BigDecimal trackerId = resolveTrackerId(staticCfg, paramMap, oldSnapshot, null);
            publishAudit(auditLog, className, methodName, trackerId,
                    oldSnapshot, serializeRequestFallback(staticCfg, paramMap), null, statusId);
            throw ex;
        }

        JsonNode newSnapshot = resolveNewData(staticCfg, paramMap, result, pjp);
        BigDecimal trackerId = resolveTrackerId(staticCfg, paramMap, oldSnapshot, newSnapshot);

        List<String> changedFields = null;
        if (oldSnapshot != null && newSnapshot != null) {
            changedFields = diffFields(oldSnapshot, newSnapshot);
        }

        publishAudit(auditLog, className, methodName, trackerId,
                oldSnapshot, newSnapshot, changedFields, statusId);

        return result;
    }

    // ═════════════════════════════════════════════════════════════════════
    // STATIC CONFIG — resolved once per method, then cached
    // ═════════════════════════════════════════════════════════════════════

    private StaticAuditConfig resolveStaticConfig(AuditLog auditLog, ProceedingJoinPoint pjp,
                                                  String[] paramNames) {
        StaticAuditConfig cfg = new StaticAuditConfig();
        AuditActionEnum action = auditLog.action();
        cfg.action = action;
        Object target = pjp.getTarget();
        boolean fetchMethodUserDefined = !auditLog.fetchMethod().isBlank();
        boolean trackerParamUserDefined = !auditLog.trackerParam().isBlank();
        boolean trackerIdFieldUserDefined = !auditLog.trackerIdField().equals("auditTrackerId");

        cfg.trackerParam = trackerParamUserDefined
                ? auditLog.trackerParam()
                : autoDetectTrackerParam(paramNames);

        cfg.fetchMethod = fetchMethodUserDefined
                ? auditLog.fetchMethod()
                : autoDetectFetchMethod(target, cfg.trackerParam);

        cfg.captureOldData = auditLog.captureOldData()
                             || ((action == AuditActionEnum.UPDATE || action == AuditActionEnum.DELETE)
                                 && cfg.fetchMethod != null);
        cfg.captureRequest = switch (action) {
            case DELETE, LOGOUT -> false;
            default -> auditLog.captureRequest();
        };
        cfg.captureResponse = auditLog.captureResponse() || (action == AuditActionEnum.CREATE);

        cfg.trackerIdField = trackerIdFieldUserDefined
                ? auditLog.trackerIdField()
                : autoDetectTrackerIdField(target, cfg.fetchMethod);

        log.info("[AuditAspect] Resolved config for [{}.{}] action={} | " +
                 "fetchMethod='{}' ({}) | trackerParam='{}' ({}) | trackerIdField='{}' ({}) | " +
                 "captureOldData={} captureRequest={} captureResponse={}",
                target.getClass().getSimpleName(), pjp.getSignature().getName(), action,
                cfg.fetchMethod,      fetchMethodUserDefined      ? "user-defined" : "auto-detected",
                cfg.trackerParam,     trackerParamUserDefined     ? "user-defined" : "auto-detected",
                cfg.trackerIdField,   trackerIdFieldUserDefined   ? "user-defined" : "auto-detected",
                cfg.captureOldData, cfg.captureRequest, cfg.captureResponse);

        return cfg;
    }

    private String autoDetectTrackerParam(String[] paramNames) {
        if (paramNames == null) return null;
        for (String name : paramNames) {
            if (name.equalsIgnoreCase("id") || name.equalsIgnoreCase("uuid")) return name;
        }
        for (String name : paramNames) {
            String lower = name.toLowerCase();
            if (lower.endsWith("id") || lower.endsWith("uuid")) return name;
        }
        return null;
    }

    private String autoDetectFetchMethod(Object target, String trackerParam) {
        if (trackerParam == null) return null;
        for (String candidate : FETCH_METHOD_CANDIDATES) {
            if (hasMethod(target.getClass(), candidate)) return candidate;
        }
        for (Class<?> c = target.getClass(); c != null && c != Object.class; c = c.getSuperclass()) {
            for (Method m : c.getDeclaredMethods()) {
                if (m.getParameterCount() != 1) continue;
                String name  = m.getName();
                String lower = name.toLowerCase();
                if ((lower.startsWith("get") || lower.startsWith("find")) && lower.contains("entity")) {
                    return name;
                }
            }
        }
        return null;
    }

    private boolean hasMethod(Class<?> clazz, String methodName) {
        for (Class<?> c = clazz; c != null && c != Object.class; c = c.getSuperclass()) {
            for (Method m : c.getDeclaredMethods()) {
                if (m.getName().equals(methodName) && m.getParameterCount() == 1) return true;
            }
        }
        return false;
    }

    private String autoDetectTrackerIdField(Object target, String fetchMethodName) {
        if (fetchMethodName == null) return "auditTrackerId";
        for (Class<?> c = target.getClass(); c != null && c != Object.class; c = c.getSuperclass()) {
            for (Method m : c.getDeclaredMethods()) {
                if (!m.getName().equals(fetchMethodName) || m.getParameterCount() != 1) continue;
                Class<?> returnType = unwrapOptionalType(m);
                if (returnType == null || returnType == Object.class) continue;
                String idField = findIdField(returnType);
                return idField != null ? idField : "auditTrackerId";
            }
        }
        return "auditTrackerId";
    }

    private Class<?> unwrapOptionalType(Method m) {
        Class<?> raw = m.getReturnType();
        if (!Optional.class.isAssignableFrom(raw)) return raw;
        java.lang.reflect.Type generic = m.getGenericReturnType();
        if (generic instanceof java.lang.reflect.ParameterizedType pt) {
            java.lang.reflect.Type[] args = pt.getActualTypeArguments();
            if (args.length == 1 && args[0] instanceof Class<?> cls) return cls;
        }
        return null;
    }

    private String findIdField(Class<?> clazz) {
        for (Class<?> c = clazz; c != null && c != Object.class; c = c.getSuperclass()) {
            for (Field f : c.getDeclaredFields()) {
                if (f.isAnnotationPresent(jakarta.persistence.Id.class)) return f.getName();
            }
        }
        for (Class<?> c = clazz; c != null && c != Object.class; c = c.getSuperclass()) {
            for (Field f : c.getDeclaredFields()) {
                if (f.getName().toLowerCase().endsWith("id")) return f.getName();
            }
        }
        return null;
    }

    // ═════════════════════════════════════════════════════════════════════
    // tracker_id RESOLUTION
    // ═════════════════════════════════════════════════════════════════════

    private BigDecimal resolveTrackerId(StaticAuditConfig cfg, Map<String, Object> paramMap,
                                        JsonNode oldSnapshot, JsonNode newSnapshot) {
        if (cfg.trackerIdField != null && !cfg.trackerIdField.isBlank()) {
            BigDecimal fromOld = extractNumericField(oldSnapshot, cfg.trackerIdField);
            if (fromOld != null) return fromOld;
            BigDecimal fromNew = extractNumericField(newSnapshot, cfg.trackerIdField);
            if (fromNew != null) return fromNew;
        }
        if (cfg.trackerParam != null) {
            Object raw = paramMap.get(cfg.trackerParam);
            if (raw instanceof Number num) return BigDecimal.valueOf(num.longValue());
        }
        return null;
    }

    private BigDecimal extractNumericField(JsonNode node, String fieldName) {
        if (node == null || !node.has(fieldName)) return null;
        JsonNode fieldNode = node.get(fieldName);
        if (fieldNode == null || fieldNode.isNull()) return null;
        try {
            return new BigDecimal(fieldNode.asText());
        } catch (NumberFormatException ex) {
            log.debug("AuditAspect: field '{}' value '{}' is not numeric", fieldName, fieldNode.asText());
            return null;
        }
    }

    // ═════════════════════════════════════════════════════════════════════
    // NEW DATA RESOLUTION
    // ═════════════════════════════════════════════════════════════════════

    private JsonNode resolveNewData(StaticAuditConfig cfg, Map<String, Object> paramMap,
                                    Object result, ProceedingJoinPoint pjp) {
        if (cfg.action == AuditActionEnum.DELETE) {
            return null;
        }
        if (cfg.captureOldData && cfg.fetchMethod != null && cfg.trackerParam != null) {
            Object refetched = fetchEntityState(pjp, cfg, paramMap);
            if (refetched != null) return objectMapper.valueToTree(refetched);
            return null;
        }
        if (cfg.captureResponse && result != null) {
            return objectMapper.valueToTree(result);
        }
        if (cfg.captureRequest) {
            Object data = buildRequestData(cfg, paramMap);
            return data != null ? objectMapper.valueToTree(data) : null;
        }
        return null;
    }

    // ═════════════════════════════════════════════════════════════════════
    // ENTITY STATE FETCH
    // ═════════════════════════════════════════════════════════════════════

    private Object fetchEntityState(ProceedingJoinPoint pjp, StaticAuditConfig cfg,
                                    Map<String, Object> paramMap) {
        if (cfg.fetchMethod == null || cfg.trackerParam == null) return null;
        Object identifier = paramMap.get(cfg.trackerParam);
        if (identifier == null) return null;

        try {
            Object target = pjp.getTarget();
            Method fetchMethod = findMethod(target.getClass(), cfg.fetchMethod, identifier.getClass());
            if (fetchMethod == null) {
                log.warn("AuditAspect: fetchMethod '{}({})' not found on {}",
                        cfg.fetchMethod, identifier.getClass().getSimpleName(),
                        target.getClass().getSimpleName());
                return null;
            }
            fetchMethod.setAccessible(true);
            Object raw = fetchMethod.invoke(target, identifier);
            if (raw instanceof Optional<?> opt) return opt.orElse(null);
            return raw;
        } catch (Exception ex) {
            log.error("AuditAspect: fetchEntityState failed via '{}' — {}",
                    cfg.fetchMethod, ex.getMessage(), ex);
            return null;
        }
    }

    private Method findMethod(Class<?> clazz, String methodName, Class<?> paramType) {
        for (Class<?> c = clazz; c != null && c != Object.class; c = c.getSuperclass()) {
            for (Method m : c.getDeclaredMethods()) {
                if (!m.getName().equals(methodName) || m.getParameterCount() != 1) continue;
                if (m.getParameterTypes()[0].isAssignableFrom(paramType)) return m;
                // Handle Number subtype mismatch (e.g., Integer vs Long from path variable binding)
                if (Number.class.isAssignableFrom(m.getParameterTypes()[0])
                    && Number.class.isAssignableFrom(paramType)) return m;
            }
        }
        return null;
    }

    // ═════════════════════════════════════════════════════════════════════
    // REQUEST DATA
    // ═════════════════════════════════════════════════════════════════════

    private Object buildRequestData(StaticAuditConfig cfg, Map<String, Object> paramMap) {
        if (!cfg.captureRequest || paramMap.isEmpty()) return null;
        Map<String, Object> filtered = new LinkedHashMap<>();
        paramMap.forEach((name, value) -> {
            if (value instanceof jakarta.servlet.http.HttpServletRequest) return;
            if (value instanceof jakarta.servlet.http.HttpServletResponse) return;
            filtered.put(name, value);
        });
        return filtered.isEmpty() ? null : filtered;
    }

    private JsonNode serializeRequestFallback(StaticAuditConfig cfg, Map<String, Object> paramMap) {
        Object data = buildRequestData(cfg, paramMap);
        return data != null ? objectMapper.valueToTree(data) : null;
    }

    // ═════════════════════════════════════════════════════════════════════
    // DIFF
    // ═════════════════════════════════════════════════════════════════════

    private static final TypeReference<Map<String, Object>> MAP_TYPE = new TypeReference<>() {};

    private List<String> diffFields(JsonNode oldNode, JsonNode newNode) {
        try {
            if ((oldNode != null && oldNode.isArray()) || (newNode != null && newNode.isArray())) {
                if (!Objects.equals(oldNode, newNode)) {
                    return List.of("bulk_items");
                }
                return Collections.emptyList();
            }
            Map<String, Object> oldMap = objectMapper.convertValue(oldNode, MAP_TYPE);
            Map<String, Object> newMap = objectMapper.convertValue(newNode, MAP_TYPE);
            List<String> changed = new ArrayList<>();
            compareMaps("", oldMap, newMap, changed);
            return changed;
        } catch (Exception ex) {
            log.error("AuditAspect: diff failed — {}", ex.getMessage(), ex);
            return Collections.emptyList();
        }
    }

    @SuppressWarnings("unchecked")
    private void compareMaps(String prefix, Map<String, Object> oldMap,
                             Map<String, Object> newMap, List<String> changed) {
        Set<String> allKeys = new LinkedHashSet<>();
        if (oldMap != null) allKeys.addAll(oldMap.keySet());
        if (newMap != null) allKeys.addAll(newMap.keySet());

        for (String key : allKeys) {
            if (IGNORED_FIELDS.contains(key.toLowerCase())) continue;

            Object oldVal = oldMap != null ? oldMap.get(key) : null;
            Object newVal = newMap != null ? newMap.get(key) : null;
            String fieldPath = prefix.isEmpty() ? key : prefix + "." + key;

            if (oldVal instanceof Map && newVal instanceof Map) {
                compareMaps(fieldPath, (Map<String, Object>) oldVal,
                        (Map<String, Object>) newVal, changed);
                continue;
            }
            if (oldVal instanceof List && newVal instanceof List) {
                if (!Objects.equals(oldVal, newVal)) changed.add(fieldPath);
                continue;
            }
            if (oldVal instanceof Number && newVal instanceof Number) {
                try {
                    if (new BigDecimal(oldVal.toString())
                                .compareTo(new BigDecimal(newVal.toString())) != 0) {
                        changed.add(fieldPath);
                    }
                } catch (NumberFormatException e) {
                    if (!Objects.equals(oldVal.toString(), newVal.toString()))
                        changed.add(fieldPath);
                }
                continue;
            }
            // Normalise to String for cross-type comparison (e.g. Short serialised as "active" via custom serializer)
            String oldStr = oldVal != null ? oldVal.toString() : null;
            String newStr = newVal != null ? newVal.toString() : null;
            if (!Objects.equals(oldStr, newStr)) changed.add(fieldPath);
        }
    }

    // ═════════════════════════════════════════════════════════════════════
    // PUBLISH & UTILS
    // ═════════════════════════════════════════════════════════════════════

    private void publishAudit(AuditLog auditLog, String className, String methodName,
                              BigDecimal trackerId, Object oldData, Object newData,
                              List<String> changedFields, short statusId) {
        try {
            String funcName = auditLog.description().isBlank() ? methodName : auditLog.description();
            auditPublisher.publish(
                    (short) auditLog.action().getActionId(),
                    funcName, className,
                    (short) auditLog.menu().getMenuId(),
                    trackerId,
                    oldData, newData,
                    changedFields, statusId
            );
        } catch (Exception ex) {
            log.error("AuditAspect: failed to publish — {}", ex.getMessage(), ex);
        }
    }

    private Map<String, Object> buildParamMap(String[] names, Object[] values) {
        if (values == null || values.length == 0) return Collections.emptyMap();
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i < values.length; i++) {
            String key = (names != null && i < names.length) ? names[i] : "arg" + i;
            map.put(key, values[i]);
        }
        return map;
    }

    // ═════════════════════════════════════════════════════════════════════
    // CACHED STATIC CONFIG (resolved once per annotated method via reflection)
    // ═════════════════════════════════════════════════════════════════════

    private static class StaticAuditConfig {
        AuditActionEnum action;
        boolean captureOldData;
        boolean captureRequest;
        boolean captureResponse;
        String trackerParam;
        String fetchMethod;
        String trackerIdField;
    }
}
