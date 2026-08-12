package com.auditmesh.collector.controller;

import com.auditmesh.collector.entity.AuditLogImport;
import com.auditmesh.collector.service.LogImportBatchService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;
import java.util.UUID;

/**
 * AuditMesh v2 — Log File Import Controller.
 *
 * <p>Ported and enhanced from the old-version Spring Batch file import feature.
 * Supports multipart file upload for bulk importing audit log data from:
 * <ul>
 *   <li>JSON Batch (NDJSON or JSON array)</li>
 *   <li>Old-version pipe-delimited log files</li>
 *   <li>CSV files with header row</li>
 * </ul>
 *
 * <p>Processing is always asynchronous — the client receives a job ID immediately
 * and polls for completion status.
 */
@Slf4j
@RestController
@RequestMapping("/api/v2/import")
@RequiredArgsConstructor
@Tag(name = "Log Import", description = "Bulk audit log file import endpoints")
public class LogImportController {

    private final LogImportBatchService importService;

    // ─────────────────────────────────────────────────────────────────────────
    // UPLOAD
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * POST /api/v2/import
     * Upload a log file for async bulk import.
     *
     * <p>Supported file formats (via {@code format} param):
     * <ul>
     *   <li>{@code JSON_BATCH} (default) — NDJSON or JSON array of AuditEventDto</li>
     *   <li>{@code OLD_VERSION_LOG} — Pipe-delimited legacy format</li>
     *   <li>{@code CSV} — Comma-separated with header row</li>
     * </ul>
     *
     * @param file            the uploaded log file (multipart)
     * @param applicationName optional application name to tag the import
     * @param format          file format: JSON_BATCH | OLD_VERSION_LOG | CSV
     * @return import job record with status PENDING and a job ID for polling
     */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload a log file for bulk import",
               description = "Accepts JSON_BATCH, OLD_VERSION_LOG, or CSV format. Returns a job ID for status polling.")
    public ResponseEntity<AuditLogImport> uploadFile(
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String applicationName,
            @RequestParam(defaultValue = "JSON_BATCH") String format) {

        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        log.info("AuditMesh: import job submitted — file={}, size={}, format={}",
                file.getOriginalFilename(), file.getSize(), format);

        AuditLogImport job = importService.submitImport(file, applicationName, format);
        return ResponseEntity.accepted().body(job);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // STATUS POLLING
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * GET /api/v2/import/status/{jobId}
     * Poll the status of an import job.
     *
     * <p>Status lifecycle: {@code PENDING → PROCESSING → COMPLETED | FAILED}
     */
    @GetMapping("/status/{jobId}")
    @Operation(summary = "Get import job status",
               description = "Returns current status, records processed/skipped, and error message if failed")
    public ResponseEntity<AuditLogImport> getJobStatus(@PathVariable UUID jobId) {
        try {
            return ResponseEntity.ok(importService.getJobStatus(jobId));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // LIST JOBS
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * GET /api/v2/import
     * List all import jobs, paginated, newest first.
     */
    @GetMapping
    @Operation(summary = "List all import jobs",
               description = "Returns paginated list of import jobs ordered by creation date descending")
    public ResponseEntity<Page<AuditLogImport>> listJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(importService.listJobs(page, Math.min(size, 100)));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SUPPORTED FORMATS
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * GET /api/v2/import/formats
     * Returns metadata about supported file formats.
     */
    @GetMapping("/formats")
    @Operation(summary = "List supported import file formats")
    public ResponseEntity<Map<String, Object>> getSupportedFormats() {
        return ResponseEntity.ok(Map.of(
                "formats", Map.of(
                        "JSON_BATCH", "NDJSON (one JSON object per line) or JSON array of AuditEventDto. Default.",
                        "OLD_VERSION_LOG", "Pipe-delimited legacy format: TIMESTAMP|TRACE_ID|SPAN_ID|APP|METHOD|URL|STATUS|DURATION_MS",
                        "CSV", "Comma-separated with header row. Columns: trace_id,span_id,application_name,event_type,http_method,url,status_code,duration_ms"
                ),
                "maxFileSizeMB", 100,
                "chunkSize", 500
        ));
    }
}
