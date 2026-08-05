package com.safephv.collector.controller;

import com.safephv.collector.dto.AuditEventDto;
import com.safephv.collector.service.AuditCollectorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.List;

@RestController
@RequestMapping("/api/v1/audit/events")
@CrossOrigin(origins = "*")
public class AuditIngestionController {

    private final AuditCollectorService collectorService;

    @Autowired
    public AuditIngestionController(AuditCollectorService collectorService) {
        this.collectorService = collectorService;
    }

    @PostMapping
    public ResponseEntity<String> ingestSingle(@RequestBody AuditEventDto event) {
        collectorService.ingestBatch(Collections.singletonList(event));
        return ResponseEntity.ok("Event ingested successfully");
    }

    @PostMapping("/batch")
    public ResponseEntity<String> ingestBatch(@RequestBody List<AuditEventDto> events) {
        collectorService.ingestBatch(events);
        return ResponseEntity.ok("Batch of " + (events != null ? events.size() : 0) + " events ingested successfully");
    }
}
