package com.topiapi.safephv.common.audit.repository;

import com.topiapi.safephv.common.audit.entity.SysAuditAction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SysAuditActionRepository extends JpaRepository<SysAuditAction, Short> {
}