package com.topiapi.safephv.common.audit.service;

import com.topiapi.safephv.common.audit.dto.AuditLogResponseDto;
import com.topiapi.safephv.common.audit.dto.MenuDto;
import com.topiapi.safephv.common.audit.enums.MenuEnum;
import com.topiapi.safephv.common.audit.projection.AuditLogProjection;
import com.topiapi.safephv.common.audit.repository.SysAuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SysAuditLogService {

    private final SysAuditLogRepository sysAuditLogRepository;

    public List<MenuDto> getAllMenus() {
        return Arrays.stream(MenuEnum.values())
                .map(menu -> new MenuDto(
                        menu.getMenuId(),
                        menu.getMenuCode(),
                        menu.getMenuName()
                ))
                .toList();
    }

    public Page<AuditLogResponseDto> getAuditLogs(
            int page,
            int size,
            String search,
            Integer menuId,
            UUID userUuid,
            String action,
            LocalDateTime startDate,
            LocalDateTime endDate) {

        Pageable pageable = PageRequest.of(
                page - 1,
                size,
                Sort.by(Sort.Direction.DESC, "dateTime")
        );

        String actionValue = (action != null && !action.isBlank())
                ? action.toUpperCase()
                : null;

        Page<AuditLogProjection> logs =
                sysAuditLogRepository.getAuditLogs(
                        search, menuId, userUuid, actionValue, startDate, endDate, pageable
                );

        return logs.map(this::mapToDto);
    }

    private AuditLogResponseDto mapToDto(AuditLogProjection log) {
        MenuEnum menuEnum = MenuEnum.fromId(log.getMenuId());

        return AuditLogResponseDto.builder()
                .auditLogUUID(log.getAuditLogUuid())
                .menuName(menuEnum != null ? menuEnum.getMenuName() : "UNKNOWN")
                .userName(log.getUserName())
                .userType(log.getUserType())
                .dateTime(log.getDateTime())
                .action(log.getAction())
                .build();
    }
}
