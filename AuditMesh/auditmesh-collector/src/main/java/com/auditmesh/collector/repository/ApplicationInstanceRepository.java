package com.auditmesh.collector.repository;

import com.auditmesh.collector.entity.ApplicationInstanceEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

/**
 * AuditMesh v2 — ApplicationInstance JPA repository.
 */
@Repository
public interface ApplicationInstanceRepository extends JpaRepository<ApplicationInstanceEntity, String>,
        JpaSpecificationExecutor<ApplicationInstanceEntity> {

    List<ApplicationInstanceEntity> findByStatus(String status);

    List<ApplicationInstanceEntity> findByStatusAndDeletedAtIsNull(String status);

    List<ApplicationInstanceEntity> findByApplicationName(String applicationName);

    List<ApplicationInstanceEntity> findByApplicationNameAndDeletedAtIsNull(String applicationName);

    long countByDeletedAtIsNull();

    long countByStatusAndDeletedAtIsNull(String status);

    /** Find instances that haven't sent a heartbeat recently (stale, excluding deleted). */
    @Query("SELECT i FROM ApplicationInstanceEntity i WHERE i.lastHeartbeat < :before AND i.status = 'ACTIVE' AND i.deletedAt IS NULL")
    List<ApplicationInstanceEntity> findStaleInstances(@Param("before") Instant before);

    /** Mark stale instances as OFFLINE. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE ApplicationInstanceEntity i SET i.status = 'OFFLINE', i.statusCode = 0 WHERE i.lastHeartbeat < :before AND i.status = 'ACTIVE' AND i.deletedAt IS NULL")
    int markStaleInstancesOffline(@Param("before") Instant before);
}
