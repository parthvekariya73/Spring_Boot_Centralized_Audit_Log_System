package com.topiapi.safephv.common.audit.projection;

import java.time.LocalDateTime;
import java.util.UUID;

public interface AuditLogProjection {

    UUID getAuditLogUuid();
    Integer getMenuId();
    String getUserName();
    String getUserType();
    LocalDateTime getDateTime();
    String getAction();
}