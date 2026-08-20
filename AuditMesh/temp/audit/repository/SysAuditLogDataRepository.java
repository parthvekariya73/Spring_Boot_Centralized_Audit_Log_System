package com.topiapi.safephv.common.audit.repository;

import com.topiapi.safephv.common.audit.entity.AuditLogId;
import com.topiapi.safephv.common.audit.entity.SysAuditLogData;
import com.topiapi.safephv.common.audit.projection.AuditLogDataProjection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface SysAuditLogDataRepository extends JpaRepository<SysAuditLogData, AuditLogId> {

    @Query(value = """
            select
            data.created_at as createdAt,
            CAST(data.new_data as varchar) as newData,
            CAST(data.old_data as varchar) as oldData,
            CAST(data.changed_fields as varchar) as changedFields
            from system.sys_audit_log_data data
            left join system.sys_audit_log log
            on data.audit_log_id = log.audit_log_id
            where log.audit_log_uuid = :uuid
            """, nativeQuery = true)
    Optional<AuditLogDataProjection> findAuditLogDataByUuid(@Param("uuid") UUID uuid);
}