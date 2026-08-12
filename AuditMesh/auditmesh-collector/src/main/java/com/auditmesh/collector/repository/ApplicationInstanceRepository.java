package com.auditmesh.collector.repository;

import com.auditmesh.collector.entity.ApplicationInstanceEntity;
import org.springframework.data.jpa.repository.JpaRepository;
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
public interface ApplicationInstanceRepository extends JpaRepository<ApplicationInstanceEntity, String> {

    List<ApplicationInstanceEntity> findByStatus(String status);

    List<ApplicationInstanceEntity> findByApplicationName(String applicationName);

    /** Find instances that haven't sent a heartbeat recently (stale). */
    @Query("SELECT i FROM ApplicationInstanceEntity i WHERE i.lastHeartbeat < :before AND i.status = 'ACTIVE'")
    List<ApplicationInstanceEntity> findStaleInstances(@Param("before") Instant before);

    /** Mark stale instances as OFFLINE. */
    @Modifying
    @Query("UPDATE ApplicationInstanceEntity i SET i.status = 'OFFLINE' WHERE i.lastHeartbeat < :before AND i.status = 'ACTIVE'")
    int markStaleInstancesOffline(@Param("before") Instant before);
}
