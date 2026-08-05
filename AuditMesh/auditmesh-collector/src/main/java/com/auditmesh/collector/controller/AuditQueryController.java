package com.auditmesh.collector.controller;

import com.auditmesh.collector.dto.SearchRequestDto;
import com.auditmesh.collector.dto.TraceTreeDto;
import com.auditmesh.collector.entity.ApplicationInstanceEntity;
import com.auditmesh.collector.entity.AuditTrace;
import com.auditmesh.collector.service.AuditCollectorService;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/audit")
@CrossOrigin(origins = "*")
public class AuditQueryController {

    private final AuditCollectorService collectorService;

    public AuditQueryController(AuditCollectorService collectorService) {
        this.collectorService = collectorService;
    }

    @PostMapping("/search")
    public ResponseEntity<Page<AuditTrace>> searchTraces(@RequestBody(required = false) SearchRequestDto request) {
        if (request == null) {
            request = new SearchRequestDto();
        }
        return ResponseEntity.ok(collectorService.searchTraces(request));
    }

    @GetMapping("/trace/{traceId}")
    public ResponseEntity<TraceTreeDto> getTraceTree(@PathVariable String traceId) {
        return ResponseEntity.ok(collectorService.getTraceTree(traceId));
    }

    @GetMapping("/instances")
    public ResponseEntity<List<ApplicationInstanceEntity>> getInstances() {
        return ResponseEntity.ok(collectorService.getActiveInstances());
    }
}
