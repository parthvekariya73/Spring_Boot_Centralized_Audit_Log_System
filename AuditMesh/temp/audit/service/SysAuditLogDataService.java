package com.topiapi.safephv.common.audit.service;


import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.topiapi.safephv.common.audit.dto.AuditLogDataResponseDto;
import com.topiapi.safephv.common.audit.projection.AuditLogDataProjection;
import com.topiapi.safephv.common.audit.repository.SysAuditLogDataRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SysAuditLogDataService {

    private final SysAuditLogDataRepository sysAuditLogDataRepository;
    private final ObjectMapper objectMapper;

    public AuditLogDataResponseDto getAuditLogDataByUuid(UUID uuid) {

        Optional<AuditLogDataProjection> result =
                sysAuditLogDataRepository.findAuditLogDataByUuid(uuid);

        if (result.isEmpty()) {
            return null;
        }

        try {

            AuditLogDataProjection data = result.get();

            JsonNode newData = data.getNewData() != null
                    ? objectMapper.readTree(data.getNewData())
                    : null;

            JsonNode oldData = data.getOldData() != null
                    ? objectMapper.readTree(data.getOldData())
                    : null;

            return AuditLogDataResponseDto.builder()
                    .createdAt(data.getCreatedAt())
                    .newData(newData)
                    .oldData(oldData)
                    .changedFields(data.getChangedFields())
                    .build();

        } catch (Exception e) {
            throw new RuntimeException("Error parsing audit log JSON", e);
        }
    }
}
