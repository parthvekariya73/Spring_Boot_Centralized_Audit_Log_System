package com.auditmesh.collector.controller;

import com.auditmesh.collector.dto.AuditEventDto;
import com.auditmesh.collector.service.AuditCollectorService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/audit/events")
@CrossOrigin(origins = "*")
public class AuditIngestionController {

    private final AuditCollectorService collectorService;

    public AuditIngestionController(AuditCollectorService collectorService) {
        this.collectorService = collectorService;
    }

    @PostMapping("/batch")
    public ResponseEntity<String> receiveBatch(@RequestBody List<AuditEventDto> events) {
        collectorService.ingestBatch(events);
        return ResponseEntity.ok("Ingested " + (events != null ? events.size() : 0) + " events successfully");
    }
}
