package com.auditmesh.collector.repository;

import com.auditmesh.collector.entity.AuditLogImport;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * AuditMesh v2 — JPA repository for {@link AuditLogImport} entities.
 */
@Repository
public interface AuditLogImportRepository extends JpaRepository<AuditLogImport, UUID> {

    /** Find all import jobs ordered by creation date descending (for dashboard list). */
    Page<AuditLogImport> findAllByOrderByCreatedAtDesc(Pageable pageable);

    /** Find imports by status (PENDING / PROCESSING / COMPLETED / FAILED). */
    List<AuditLogImport> findByStatus(String status);

    /** Find imports by application name, newest first. */
    List<AuditLogImport> findByApplicationNameOrderByCreatedAtDesc(String applicationName);

    /** Count jobs currently processing (for throttle check). */
    long countByStatus(String status);

    /** Mark all PENDING jobs as PROCESSING (batch pickup). */
    @Modifying
    @Transactional
    @Query("UPDATE AuditLogImport a SET a.status = 'FAILED', a.errorMessage = :msg " +
           "WHERE a.status = 'PROCESSING' AND a.startedAt < :cutoff")
    int markStuckJobsAsFailed(java.time.Instant cutoff, String msg);
}
