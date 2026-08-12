package com.auditmesh.collector.service;

import com.auditmesh.collector.entity.AuditLogImport;
import com.auditmesh.collector.repository.AuditLogImportRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * AuditMesh v2 — Log Import Batch Service.
 *
 * <p>Ported and enhanced from the old-version Spring Batch log importer.
 * Supports three file formats:
 * <ul>
 *   <li>{@code JSON_BATCH} — NDJSON (one AuditEventDto per line) or JSON array</li>
 *   <li>{@code OLD_VERSION_LOG} — Legacy pipe-delimited log format from old writer JAR</li>
 *   <li>{@code CSV} — Comma-separated values with header row</li>
 * </ul>
 *
 * <p>Processing is fully async — the controller returns immediately with a job ID
 * and the client polls {@code GET /api/v2/import/status/{jobId}} for progress.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class LogImportBatchService {

    private final AuditLogImportRepository importRepository;
    private final AuditCollectorService collectorService;

    private final ObjectMapper objectMapper = new ObjectMapper()
            .registerModule(new JavaTimeModule());

    private static final int CHUNK_SIZE = 500;

    // ─────────────────────────────────────────────────────────────────────────
    // SUBMIT
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Creates an import job record and triggers async processing.
     *
     * @param file            the uploaded file
     * @param applicationName optional application name override
     * @param fileFormat      JSON_BATCH | OLD_VERSION_LOG | CSV
     * @return the saved {@link AuditLogImport} job record
     */
    @Transactional
    public AuditLogImport submitImport(MultipartFile file,
                                       String applicationName,
                                       String fileFormat) {
        AuditLogImport job = new AuditLogImport();
        job.setId(UUID.randomUUID());
        job.setFileName(file.getOriginalFilename());
        job.setFileSize(file.getSize());
        job.setApplicationName(applicationName);
        job.setFileFormat(fileFormat != null ? fileFormat.toUpperCase() : "JSON_BATCH");
        job.setStatus("PENDING");
        job.setCreatedAt(Instant.now());
        importRepository.save(job);

        // Trigger async processing
        processAsync(job.getId(), file, fileFormat);

        return job;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // ASYNC PROCESSING
    // ─────────────────────────────────────────────────────────────────────────

    @Async
    public void processAsync(UUID jobId, MultipartFile file, String fileFormat) {
        AuditLogImport job = importRepository.findById(jobId).orElse(null);
        if (job == null) return;

        job.setStatus("PROCESSING");
        job.setStartedAt(Instant.now());
        importRepository.save(job);

        int processed = 0;
        int skipped   = 0;

        try {
            String format = (fileFormat != null) ? fileFormat.toUpperCase() : "JSON_BATCH";
            switch (format) {
                case "OLD_VERSION_LOG" -> {
                    int[] result = processOldVersionLog(file);
                    processed = result[0];
                    skipped   = result[1];
                }
                case "CSV" -> {
                    int[] result = processCsvFile(file);
                    processed = result[0];
                    skipped   = result[1];
                }
                default -> {
                    int[] result = processJsonBatch(file);
                    processed = result[0];
                    skipped   = result[1];
                }
            }

            job.setStatus("COMPLETED");
            job.setRecordsProcessed(processed);
            job.setRecordsSkipped(skipped);
            job.setCompletedAt(Instant.now());
            log.info("AuditMesh import job {} completed: {} records, {} skipped", jobId, processed, skipped);

        } catch (Exception e) {
            job.setStatus("FAILED");
            job.setErrorMessage(e.getMessage());
            job.setCompletedAt(Instant.now());
            log.error("AuditMesh import job {} failed: {}", jobId, e.getMessage(), e);
        }

        importRepository.save(job);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // FORMAT PARSERS
    // ─────────────────────────────────────────────────────────────────────────

    /** Parse NDJSON (newline-delimited JSON) or JSON array format. */
    private int[] processJsonBatch(MultipartFile file) throws Exception {
        int processed = 0, skipped = 0;
        String content = new String(file.getBytes(), StandardCharsets.UTF_8).trim();

        List<Map<String, Object>> records;
        if (content.startsWith("[")) {
            // JSON array
            records = objectMapper.readValue(content, new TypeReference<>() {});
        } else {
            // NDJSON — one JSON object per line
            records = new ArrayList<>();
            for (String line : content.split("\n")) {
                line = line.trim();
                if (!line.isEmpty()) {
                    try {
                        records.add(objectMapper.readValue(line, new TypeReference<>() {}));
                    } catch (Exception e) {
                        skipped++;
                    }
                }
            }
        }

        // Process in chunks
        for (int i = 0; i < records.size(); i += CHUNK_SIZE) {
            List<Map<String, Object>> chunk = records.subList(i, Math.min(i + CHUNK_SIZE, records.size()));
            try {
                var dtos = objectMapper.convertValue(chunk,
                        new TypeReference<List<com.auditmesh.collector.dto.AuditEventDto>>() {});
                collectorService.ingestBatch(dtos);
                processed += chunk.size();
            } catch (Exception e) {
                skipped += chunk.size();
                log.warn("AuditMesh import: chunk failed, skipping {} records: {}", chunk.size(), e.getMessage());
            }
        }
        return new int[]{processed, skipped};
    }

    /**
     * Parse the old-version pipe-delimited log format.
     * Format: {@code TIMESTAMP|TRACE_ID|SPAN_ID|APP|METHOD|URL|STATUS|DURATION_MS}
     */
    private int[] processOldVersionLog(MultipartFile file) throws Exception {
        int processed = 0, skipped = 0;
        List<com.auditmesh.collector.dto.AuditEventDto> chunk = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty() || line.startsWith("#")) continue;
                try {
                    String[] parts = line.split("\\|");
                    if (parts.length < 8) { skipped++; continue; }
                    var dto = new com.auditmesh.collector.dto.AuditEventDto();
                    dto.setTraceId(parts[1].trim());
                    dto.setSpanId(parts[2].trim());
                    dto.setApplicationName(parts[3].trim());
                    dto.setEventType("HTTP_REQUEST");
                    dto.setHttpMethod(parts[4].trim());
                    dto.setUrl(parts[5].trim());
                    dto.setStatusCode(parseIntSafe(parts[6]));
                    dto.setDurationMs(parseLongSafe(parts[7]));
                    chunk.add(dto);
                    if (chunk.size() >= CHUNK_SIZE) {
                        collectorService.ingestBatch(chunk);
                        processed += chunk.size();
                        chunk.clear();
                    }
                } catch (Exception e) {
                    skipped++;
                }
            }
        }
        if (!chunk.isEmpty()) {
            collectorService.ingestBatch(chunk);
            processed += chunk.size();
        }
        return new int[]{processed, skipped};
    }

    /** Parse CSV format with header row. */
    private int[] processCsvFile(MultipartFile file) throws Exception {
        int processed = 0, skipped = 0;
        List<com.auditmesh.collector.dto.AuditEventDto> chunk = new ArrayList<>();
        String[] headers = null;

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty()) continue;
                String[] cols = line.split(",", -1);
                if (headers == null) { headers = cols; continue; }
                try {
                    var dto = new com.auditmesh.collector.dto.AuditEventDto();
                    Map<String, String> row = new java.util.HashMap<>();
                    for (int i = 0; i < headers.length && i < cols.length; i++) {
                        row.put(headers[i].trim().toLowerCase(), cols[i].trim());
                    }
                    dto.setTraceId(row.get("trace_id"));
                    dto.setSpanId(row.get("span_id"));
                    dto.setApplicationName(row.get("application_name"));
                    dto.setEventType(row.getOrDefault("event_type", "HTTP_REQUEST"));
                    dto.setHttpMethod(row.get("http_method"));
                    dto.setUrl(row.get("url"));
                    dto.setStatusCode(parseIntSafe(row.get("status_code")));
                    dto.setDurationMs(parseLongSafe(row.get("duration_ms")));
                    chunk.add(dto);
                    if (chunk.size() >= CHUNK_SIZE) {
                        collectorService.ingestBatch(chunk);
                        processed += chunk.size();
                        chunk.clear();
                    }
                } catch (Exception e) {
                    skipped++;
                }
            }
        }
        if (!chunk.isEmpty()) {
            collectorService.ingestBatch(chunk);
            processed += chunk.size();
        }
        return new int[]{processed, skipped};
    }

    // ─────────────────────────────────────────────────────────────────────────
    // QUERY
    // ─────────────────────────────────────────────────────────────────────────

    public AuditLogImport getJobStatus(UUID jobId) {
        return importRepository.findById(jobId).orElseThrow(
                () -> new RuntimeException("Import job not found: " + jobId));
    }

    public Page<AuditLogImport> listJobs(int page, int size) {
        return importRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size));
    }

    /** Cleanup: mark jobs stuck in PROCESSING > 30 minutes as FAILED. */
    @Transactional
    public void cleanupStuckJobs() {
        Instant cutoff = Instant.now().minus(30, ChronoUnit.MINUTES);
        int count = importRepository.markStuckJobsAsFailed(cutoff, "Job timed out after 30 minutes");
        if (count > 0) log.warn("AuditMesh: marked {} stuck import job(s) as FAILED", count);
    }

    // ─── Helpers ───────────────────────────────────────────────────────────────

    private Integer parseIntSafe(String s) {
        try { return s != null ? Integer.parseInt(s.trim()) : null; }
        catch (NumberFormatException e) { return null; }
    }

    private Long parseLongSafe(String s) {
        try { return s != null ? Long.parseLong(s.trim()) : null; }
        catch (NumberFormatException e) { return null; }
    }
}
