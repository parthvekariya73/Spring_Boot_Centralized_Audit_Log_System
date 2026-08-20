package com.topiapi.safephv.common.audit.repository;


import com.topiapi.safephv.common.audit.entity.AuditLogId;
import com.topiapi.safephv.common.audit.entity.SysAuditLog;
import com.topiapi.safephv.common.audit.projection.AuditLogProjection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.UUID;

@Repository
public interface SysAuditLogRepository extends JpaRepository<SysAuditLog, AuditLogId>, SysAuditLogCustomRepository {
    @Query(
            value = """
                        SELECT
                            al.audit_log_uuid AS auditLogUuid,
                            al.menu_id        AS menuId,
                            u.full_name       AS userName,
                            ut.user_type_name AS userType,
                            al.created_at     AS dateTime,
                            a.action_name     AS action
                        FROM system.sys_audit_log al
                        LEFT JOIN master.mst_users u
                            ON u.user_id = al.user_id
                        LEFT JOIN system.sys_audit_action a
                            ON a.action_id = al.action_id
                        LEFT JOIN master.mst_user_types ut
                            ON ut.user_type_id = u.user_type_id
                        WHERE (:action IS NULL OR UPPER(a.action_name) = UPPER(:action))
                        AND (:menuId IS NULL OR al.menu_id = :menuId)
                        AND (:userUuid IS NULL OR u.user_uuid = CAST(:userUuid AS UUID))
                        AND (
                            :search IS NULL OR
                            LOWER(CAST(al.audit_log_uuid AS TEXT)) LIKE LOWER(CONCAT('%', :search, '%')) OR
                            LOWER(CAST(al.menu_id AS TEXT)) LIKE LOWER(CONCAT('%', :search, '%')) OR
                            LOWER(u.full_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                            LOWER(ut.user_type_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                            LOWER(a.action_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                            LOWER(CAST(al.created_at AS TEXT)) LIKE LOWER(CONCAT('%', :search, '%'))
                        )
                        AND (CAST(:startDate AS TIMESTAMP) IS NULL 
                         OR al.created_at >= CAST(:startDate AS TIMESTAMP))
                        AND (CAST(:endDate AS TIMESTAMP) IS NULL 
                         OR al.created_at <= CAST(:endDate AS TIMESTAMP))
                        ORDER BY al.created_at DESC
                    """,
            countQuery = """
                        SELECT COUNT(*)
                        FROM system.sys_audit_log al
                        LEFT JOIN master.mst_users u
                            ON u.user_id = al.user_id
                        LEFT JOIN system.sys_audit_action a
                            ON a.action_id = al.action_id
                        LEFT JOIN master.mst_user_types ut
                            ON ut.user_type_id = u.user_type_id
                        WHERE (:action IS NULL OR UPPER(a.action_name) = UPPER(:action))
                        AND (:menuId IS NULL OR al.menu_id = :menuId)
                        AND (:userUuid IS NULL OR u.user_uuid = CAST(:userUuid AS UUID))
                        AND (:search IS NULL OR
                              LOWER(CAST(al.audit_log_uuid AS TEXT)) LIKE LOWER(CONCAT('%', :search, '%')) OR
                              LOWER(CAST(al.menu_id AS TEXT)) LIKE LOWER(CONCAT('%', :search, '%')) OR
                              LOWER(u.full_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                              LOWER(ut.user_type_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                              LOWER(a.action_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                              LOWER(CAST(al.created_at AS TEXT)) LIKE LOWER(CONCAT('%', :search, '%'))
                            )
                          AND (CAST(:startDate AS TIMESTAMP) IS NULL
                         OR al.created_at >= CAST(:startDate AS TIMESTAMP))
                        AND (CAST(:endDate AS TIMESTAMP) IS NULL
                         OR al.created_at <= CAST(:endDate AS TIMESTAMP))
                    """,
            nativeQuery = true
    )
    Page<AuditLogProjection> getAuditLogs(
            @Param("search") String search,
            @Param("menuId") Integer menuId,
            @Param("userUuid") UUID userUuid,
            @Param("action") String action,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable
    );

}