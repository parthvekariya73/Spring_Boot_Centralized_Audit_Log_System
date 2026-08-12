package com.auditmesh.collector.repository;

import com.auditmesh.collector.entity.AuditSpan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * AuditMesh v2 — AuditSpan JPA repository.
 */
@Repository
public interface AuditSpanRepository extends JpaRepository<AuditSpan, String> {

    List<AuditSpan> findByTrace_TraceId(String traceId);

    /** Find all exception spans. */
    @Query("SELECT s FROM AuditSpan s WHERE s.trace.traceId = :traceId AND s.eventType = 'EXCEPTION'")
    List<AuditSpan> findExceptionsByTraceId(@Param("traceId") String traceId);

    /** Count exception spans across all traces for error tracking. */
    long countByEventType(String eventType);

    /** Find spans by method name for usage analytics. */
    @Query("SELECT s.methodName, COUNT(s), AVG(s.durationMs) FROM AuditSpan s WHERE s.functionType = :type GROUP BY s.methodName ORDER BY COUNT(s) DESC")
    List<Object[]> findMethodStats(@Param("type") String functionType);
}
