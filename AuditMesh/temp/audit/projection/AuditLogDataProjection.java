package com.topiapi.safephv.common.audit.projection;

import java.time.LocalDateTime;

public interface AuditLogDataProjection {

    LocalDateTime getCreatedAt();
    String getNewData();
    String getOldData();
    String getChangedFields();
}
