package com.auditmesh.collector.repository;

import com.auditmesh.collector.entity.AuditTrace;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

@Repository
public interface AuditTraceRepository extends JpaRepository<AuditTrace, String>, JpaSpecificationExecutor<AuditTrace> {
    Page<AuditTrace> findAll(Specification<AuditTrace> spec, Pageable pageable);
}
