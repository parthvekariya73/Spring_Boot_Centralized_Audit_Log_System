package com.topiapi.safephv.common.audit.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class AuditLogResponseDto {

    private UUID auditLogUUID;
    private String menuName;
    private String userName;
    private String userType;
    private LocalDateTime dateTime;
    private String action;
}
