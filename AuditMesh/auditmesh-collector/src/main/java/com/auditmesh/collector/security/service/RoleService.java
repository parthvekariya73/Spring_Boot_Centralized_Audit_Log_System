package com.auditmesh.collector.security.service;

import com.auditmesh.collector.security.entity.RoleEntity;
import com.auditmesh.collector.security.repository.RoleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * AuditMesh v2 — Dynamic Role Resolution Service.
 * Resolves role IDs to role names dynamically from sys_role table with thread-safe caching.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RoleService {

    private static final String DEFAULT_ROLE = "VIEWER";
    private final RoleRepository roleRepository;
    private final Map<Integer, String> roleCache = new ConcurrentHashMap<>();

    /**
     * Dynamically resolves role name from sys_role table given a roleId.
     *
     * @param roleId the role ID
     * @return role name (e.g., "ADMIN", "VIEWER", "OPERATOR", or custom role from DB)
     */
    public String getRoleNameById(Integer roleId) {
        if (roleId == null) {
            return DEFAULT_ROLE;
        }

        return roleCache.computeIfAbsent(roleId, id -> roleRepository.findById(id)
                .map(RoleEntity::getRoleName)
                .orElseGet(() -> {
                    log.warn("Role ID {} not found in sys_role table. Falling back to default '{}'", id, DEFAULT_ROLE);
                    return DEFAULT_ROLE;
                }));
    }

    /**
     * Evicts cached roles (useful if roles are modified at runtime).
     */
    public void refreshRoleCache() {
        roleCache.clear();
        log.info("Role cache refreshed from sys_role table.");
    }
}
