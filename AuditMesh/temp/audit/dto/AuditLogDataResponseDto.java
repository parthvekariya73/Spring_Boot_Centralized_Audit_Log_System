package com.topiapi.safephv.common.audit.dto;

import com.fasterxml.jackson.annotation.JsonRawValue;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class AuditLogDataResponseDto {

    private LocalDateTime createdAt;
    @JsonRawValue
    private JsonNode oldData;
    @JsonRawValue
    private JsonNode newData;
    private String changedFields;

}