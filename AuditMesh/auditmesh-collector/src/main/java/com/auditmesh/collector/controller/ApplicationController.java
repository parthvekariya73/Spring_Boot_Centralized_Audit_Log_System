package com.auditmesh.collector.controller;

import com.auditmesh.collector.entity.ApplicationInstanceEntity;
import com.auditmesh.collector.repository.ApplicationInstanceRepository;
import com.auditmesh.collector.service.AuditCollectorService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * AuditMesh v2 — Application Instance Management Controller.
 *
 * <p>Handles instance registration, heartbeat updates, and deregistration.
 * Powers the dashboard "Services & Instances" view.
 *
 * <p>All endpoints are prefixed with {@code /api/v2/instances}.
 */
@Slf4j
@RestController
@RequestMapping("/api/v2/instances")
@RequiredArgsConstructor
@Tag(name = "Application Instances", description = "Instance registration, heartbeat, and management endpoints")
public class ApplicationController {

    private final ApplicationInstanceRepository instanceRepository;
    private final AuditCollectorService collectorService;

    // ─────────────────────────────────────────────────────────────────────────
    // LIST INSTANCES
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * GET /api/v2/instances
     * Returns paginated or filtered list of registered application instances.
     */
    @GetMapping
    @Operation(summary = "List and search registered instances with pagination",
               description = "Returns application instances filtered by status, applicationName, environment, and search query with pagination support")
    public ResponseEntity<Page<ApplicationInstanceEntity>> listInstances(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String applicationName,
            @RequestParam(required = false) String environment,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "lastHeartbeat") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;

        String sortProperty = switch (sortBy.toLowerCase()) {
            case "applicationname", "appname" -> "applicationName";
            case "status" -> "status";
            case "environment", "env" -> "environment";
            case "requestcount", "requests" -> "requestCount";
            case "errorcount", "errors" -> "errorCount";
            case "avgresponsems", "latency" -> "avgResponseMs";
            default -> "lastHeartbeat";
        };

        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by(direction, sortProperty));

        Specification<ApplicationInstanceEntity> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                predicates.add(cb.equal(cb.upper(root.get("status")), status.trim().toUpperCase()));
            } else {
                // By default, exclude soft-deleted instances from active views
                predicates.add(cb.isNull(root.get("deletedAt")));
                predicates.add(cb.notEqual(cb.upper(root.get("status")), "DELETED"));
            }

            if (applicationName != null && !applicationName.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("applicationName")), "%" + applicationName.trim().toLowerCase() + "%"));
            }

            if (environment != null && !environment.isBlank() && !"ALL".equalsIgnoreCase(environment)) {
                predicates.add(cb.equal(cb.lower(root.get("environment")), environment.trim().toLowerCase()));
            }

            if (search != null && !search.isBlank()) {
                String term = "%" + search.trim().toLowerCase() + "%";
                Predicate matchApp = cb.like(cb.lower(root.get("applicationName")), term);
                Predicate matchId = cb.like(cb.lower(root.get("instanceId")), term);
                Predicate matchHost = cb.like(cb.lower(root.get("hostname")), term);
                Predicate matchIp = cb.like(cb.lower(root.get("ipAddress")), term);
                Predicate matchEnv = cb.like(cb.lower(root.get("environment")), term);
                predicates.add(cb.or(matchApp, matchId, matchHost, matchIp, matchEnv));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<ApplicationInstanceEntity> resultPage = instanceRepository.findAll(spec, pageable);
        return ResponseEntity.ok(resultPage);
    }

    /**
     * GET /api/v2/instances/{instanceId}
     * Returns a single instance by ID.
     */
    @GetMapping("/{instanceId}")
    @Operation(summary = "Get instance by ID")
    public ResponseEntity<ApplicationInstanceEntity> getInstance(@PathVariable String instanceId) {
        return instanceRepository.findById(instanceId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // HEARTBEAT
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * POST /api/v2/instances/heartbeat
     * Called by {@code HeartbeatScheduler} in the starter library every 30 seconds.
     * Creates or updates the instance registration. Auto-revives soft-deleted instances.
     *
     * <p>Request body example:
     * <pre>{@code
     * {
     *   "instanceId": "order-service-abc123",
     *   "applicationName": "order-service",
     *   "applicationVersion": "2.1.0",
     *   "environment": "prod",
     *   "hostname": "server-01.internal",
     *   "ipAddress": "10.0.1.42"
     * }
     * }</pre>
     */
    @PostMapping("/heartbeat")
    @Transactional
    @Operation(summary = "Receive heartbeat from starter",
               description = "Creates, updates, or revives instance registration. Called every 30s by HeartbeatScheduler.")
    public ResponseEntity<Map<String, Object>> receiveHeartbeat(
            @RequestBody Map<String, String> heartbeatPayload) {

        String instanceId      = heartbeatPayload.get("instanceId");
        String applicationName = heartbeatPayload.get("applicationName");
        String version         = heartbeatPayload.getOrDefault("applicationVersion", "unknown");
        String environment     = heartbeatPayload.getOrDefault("environment", "dev");
        String hostname        = heartbeatPayload.get("hostname");
        String ipAddress       = heartbeatPayload.get("ipAddress");

        if (instanceId == null || instanceId.isBlank() || applicationName == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "instanceId and applicationName are required"));
        }

        ApplicationInstanceEntity instance = instanceRepository.findById(instanceId)
                .orElse(new ApplicationInstanceEntity(instanceId, applicationName, version, environment));

        instance.setLastHeartbeat(Instant.now());
        instance.markActive(); // Sets status="ACTIVE", statusCode=1, deletedAt=null
        instance.setApplicationName(applicationName);
        instance.setApplicationVersion(version);
        instance.setEnvironment(environment);
        if (hostname != null) instance.setHostname(hostname);
        if (ipAddress != null) instance.setIpAddress(ipAddress);

        instanceRepository.save(instance);

        log.debug("AuditMesh: heartbeat received from {} [{}]", applicationName, instanceId);

        return ResponseEntity.ok(Map.of(
                "status", "ok",
                "instanceId", instanceId,
                "timestamp", Instant.now().toString()
        ));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // DEREGISTER (SOFT DELETE)
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * DELETE /api/v2/instances/{instanceId}
     * Soft-deletes an instance (status=9/DELETED, deleted_at=now()).
     * Never deletes historical audit traces.
     */
    @DeleteMapping("/{instanceId}")
    @Transactional
    @Operation(summary = "Deregister / Soft-delete an instance",
               description = "Soft-deletes the instance record (status=9/DELETED, deleted_at=now). Audit traces are safely preserved.")
    public ResponseEntity<Map<String, Object>> deregisterInstance(@PathVariable String instanceId) {
        return instanceRepository.findById(instanceId).map(instance -> {
            instance.markDeleted(); // Sets status="DELETED", statusCode=9, deletedAt=Instant.now()
            instanceRepository.save(instance);
            log.info("AuditMesh: instance {} soft-deleted (status=9/DELETED, deletedAt={})", instanceId, instance.getDeletedAt());
            return ResponseEntity.ok(Map.<String, Object>of(
                    "status", "deleted",
                    "instanceId", instanceId,
                    "deletedAt", instance.getDeletedAt().toString()
            ));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CLEANUP
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * DELETE /api/v2/instances/{instanceId}/data
     * Deletes all audit traces for a specific instance (data cleanup).
     */
    @DeleteMapping("/{instanceId}/data")
    @Operation(summary = "Delete all audit data for an instance",
               description = "Permanently deletes all audit traces for the specified application instance")
    public ResponseEntity<Map<String, Object>> deleteInstanceData(
            @PathVariable String instanceId,
            @RequestParam String applicationName) {
        collectorService.deleteByApplicationAndInstance(applicationName, instanceId);
        return ResponseEntity.ok(Map.of(
                "status", "deleted",
                "instanceId", instanceId,
                "applicationName", applicationName
        ));
    }
}
