package com.topiapi.safephv.common.audit.publicher;


import com.topiapi.safephv.common.audit.context.AuditSecurityContext;
import com.topiapi.safephv.common.audit.event.AuditEvent;
import com.topiapi.safephv.common.audit.event.AuditEventData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;


@Slf4j
@Component
@RequiredArgsConstructor
public class AuditPublisher {

    private final ApplicationEventPublisher eventPublisher;

    public void publish(short actionId, String functionName, String className,
                        short menuId, BigDecimal trackerId, Object oldData, Object newData, List<String> changedFields, short statusId) {
        AuditEventData data = AuditEventData.builder()
                .actionId(actionId)
                .functionName(functionName)
                .className(className)
                .menuId(menuId)
                .trackerId(trackerId)
                .oldData(oldData)
                .newData(newData)
                .changedFields(changedFields)
                .statusId(statusId)
                .userId(AuditSecurityContext.findCurrentUserId().orElse(1L))
                .roleId(AuditSecurityContext.findCurrentUserRoleId().orElse(null))
                .mahId(AuditSecurityContext.findCurrentMahId().orElse(null))
                .ipAddress(AuditSecurityContext.findClientIpAddress().orElse(null))
                .userAgent(AuditSecurityContext.findUserAgent().orElse(null))
                .createdBy(AuditSecurityContext.findCurrentUserId().orElse(null))
                .build();

        eventPublisher.publishEvent(new AuditEvent(this, data));
        log.debug("AuditEvent published — action={} class={} method={}", actionId, className, functionName);
    }


    public void publish(AuditEventData data) {
        if (data.getUserId() == null) data.setUserId(AuditSecurityContext.getCurrentUserId());
        if (data.getIpAddress() == null) data.setIpAddress(AuditSecurityContext.getClientIpAddress());
        if (data.getUserAgent() == null) data.setUserAgent(AuditSecurityContext.getUserAgent());
        if (data.getCreatedBy() == null) data.setCreatedBy(AuditSecurityContext.getCurrentUserId());
        if (data.getStatusId() == null) data.setStatusId((short) 1);

        eventPublisher.publishEvent(new AuditEvent(this, data));
    }
}