package com.safephv.collector.repository;

import com.safephv.collector.entity.AuditSpan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditSpanRepository extends JpaRepository<AuditSpan, String> {
    List<AuditSpan> findByTrace_TraceId(String traceId);
}
