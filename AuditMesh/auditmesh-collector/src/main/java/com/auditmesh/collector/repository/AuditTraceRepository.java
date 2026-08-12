package com.auditmesh.collector.repository;

import com.auditmesh.collector.entity.AuditTrace;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

/**
 * AuditMesh v2 — AuditTrace JPA repository.
 *
 * <p>Includes custom analytics queries using PostgreSQL native functions for
 * server-side aggregation (avoiding in-memory computation).
 */
@Repository
public interface AuditTraceRepository extends JpaRepository<AuditTrace, String>,
        JpaSpecificationExecutor<AuditTrace> {

    /** Count traces for a specific application (for analytics summary). */
    long countByApplicationName(String applicationName);

    /** Count error traces (status >= 400) per application. */
    @Query("SELECT COUNT(t) FROM AuditTrace t WHERE t.applicationName = :appName AND t.statusCode >= 400")
    long countErrorsByApplicationName(@Param("appName") String applicationName);

    /** Count all error traces globally. */
    @Query("SELECT COUNT(t) FROM AuditTrace t WHERE t.statusCode >= 400")
    long countAllErrors();

    /** Average response time across all traces. */
    @Query("SELECT AVG(t.durationMs) FROM AuditTrace t WHERE t.durationMs IS NOT NULL")
    Double averageDurationMs();

    /** Average response time per application. */
    @Query("SELECT AVG(t.durationMs) FROM AuditTrace t WHERE t.applicationName = :appName AND t.durationMs IS NOT NULL")
    Double averageDurationMsByApp(@Param("appName") String applicationName);

    /** Top N slowest endpoints by avg duration. */
    @Query(value = """
            SELECT url, http_method, COUNT(*) as req_count,
                   AVG(duration_ms) as avg_ms, MAX(duration_ms) as max_ms
            FROM audit_trace
            WHERE duration_ms IS NOT NULL
            GROUP BY url, http_method
            ORDER BY avg_ms DESC
            LIMIT :limit
            """, nativeQuery = true)
    List<Object[]> findTopSlowEndpoints(@Param("limit") int limit);

    /** Error rate by hour (last 24h). */
    @Query(value = """
            SELECT date_trunc('hour', created_at) as hour,
                   COUNT(*) as total,
                   SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) as errors
            FROM audit_trace
            WHERE created_at >= :since
            GROUP BY date_trunc('hour', created_at)
            ORDER BY hour ASC
            """, nativeQuery = true)
    List<Object[]> findHourlyStats(@Param("since") Instant since);

    /** Delete traces for a specific application/instance (cleanup). */
    @Modifying
    @Query("DELETE FROM AuditTrace t WHERE t.applicationName = :appName AND t.instanceId = :instanceId")
    void deleteByApplicationNameAndInstanceId(@Param("appName") String applicationName,
                                              @Param("instanceId") String instanceId);

    /** Delete traces older than a given timestamp. */
    @Modifying
    @Query("DELETE FROM AuditTrace t WHERE t.createdAt < :before")
    int deleteOlderThan(@Param("before") Instant before);

    /** Status code distribution. */
    @Query(value = """
            SELECT CASE
                WHEN status_code < 300 THEN '2xx'
                WHEN status_code < 400 THEN '3xx'
                WHEN status_code < 500 THEN '4xx'
                ELSE '5xx'
            END as range, COUNT(*) as count
            FROM audit_trace
            WHERE application_name = :appName
            GROUP BY range
            """, nativeQuery = true)
    List<Object[]> findStatusDistribution(@Param("appName") String applicationName);

    /** Top N most-called endpoints by request volume. */
    @Query(value = """
            SELECT http_method, url, COUNT(*) as req_count,
                   AVG(duration_ms) as avg_ms,
                   SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) as error_count
            FROM audit_trace
            WHERE duration_ms IS NOT NULL
            GROUP BY http_method, url
            ORDER BY req_count DESC
            LIMIT :limit
            """, nativeQuery = true)
    List<Object[]> findTopEndpointsByVolume(@Param("limit") int limit);

    // ─── Histogram count queries ───────────────────────────────────────────────

    long countByDurationMsBetween(long fromMs, long toMs);

    long countByDurationMsGreaterThanEqual(long fromMs);

    long countByApplicationNameAndDurationMsBetween(String applicationName, long fromMs, long toMs);

    long countByApplicationNameAndDurationMsGreaterThanEqual(String applicationName, long fromMs);
}
