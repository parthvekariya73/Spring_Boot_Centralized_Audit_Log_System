package com.auditmesh.collector.controller;

import com.auditmesh.collector.dto.AuditEventDto;
import com.auditmesh.collector.service.AuditCollectorService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * AuditMesh v2 — Audit Event Ingestion Controller.
 *
 * <p>Receives batched audit events from auditmesh-starter agents and persists them.
 * High-throughput endpoint designed for minimal latency.
 */
@Slf4j
@RestController
@RequestMapping("/api/v2/audit")
@RequiredArgsConstructor
@Tag(name = "Audit Ingestion", description = "Endpoints for microservices to push audit events")
public class AuditIngestionController {

    private final AuditCollectorService collectorService;

    /**
     * Bulk ingest a batch of audit events.
     * Called by auditmesh-starter background flusher every 500ms.
     */
    @PostMapping("/events/batch")
    @Operation(summary = "Ingest batch of audit events", description = "Accepts batches of up to 1000 events from any audited microservice")
    public ResponseEntity<Void> ingestBatch(@RequestBody List<AuditEventDto> events) {
        if (events == null || events.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        collectorService.ingestBatch(events);
        log.debug("Ingested batch of {} events", events.size());
        return ResponseEntity.accepted().build();
    }
}
