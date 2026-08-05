package com.safephv.collector.controller;

import com.safephv.collector.dto.SearchRequestDto;
import com.safephv.collector.dto.TraceTreeDto;
import com.safephv.collector.entity.ApplicationInstanceEntity;
import com.safephv.collector.entity.AuditTrace;
import com.safephv.collector.service.AuditCollectorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/audit")
@CrossOrigin(origins = "*")
public class AuditQueryController {

    private final AuditCollectorService collectorService;

    @Autowired
    public AuditQueryController(AuditCollectorService collectorService) {
        this.collectorService = collectorService;
    }

    @PostMapping("/search")
    public ResponseEntity<Page<AuditTrace>> searchTraces(@RequestBody(required = false) SearchRequestDto searchRequest) {
        if (searchRequest == null) {
            searchRequest = new SearchRequestDto();
        }
        return ResponseEntity.ok(collectorService.searchTraces(searchRequest));
    }

    @GetMapping("/trace/{traceId}/tree")
    public ResponseEntity<TraceTreeDto> getTraceTree(@PathVariable String traceId) {
        TraceTreeDto tree = collectorService.getTraceTree(traceId);
        if (tree == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(tree);
    }

    @GetMapping("/instances")
    public ResponseEntity<List<ApplicationInstanceEntity>> getInstances() {
        return ResponseEntity.ok(collectorService.getAllApplicationInstances());
    }
}
