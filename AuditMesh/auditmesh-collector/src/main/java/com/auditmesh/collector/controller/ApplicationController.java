package com.auditmesh.collector.controller;

import com.auditmesh.collector.entity.ApplicationInstanceEntity;
import com.auditmesh.collector.repository.ApplicationInstanceRepository;
import com.auditmesh.collector.service.AuditCollectorService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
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
     * Returns all registered application instances with their current status and stats.
     */
    @GetMapping
    @Operation(summary = "List all registered instances",
               description = "Returns all application instances with heartbeat status, version, and live stats")
    public ResponseEntity<List<ApplicationInstanceEntity>> listInstances(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String applicationName) {

        List<ApplicationInstanceEntity> instances;
        if (status != null && !status.isBlank()) {
            instances = instanceRepository.findByStatus(status.toUpperCase());
        } else if (applicationName != null && !applicationName.isBlank()) {
            instances = instanceRepository.findByApplicationName(applicationName);
        } else {
            instances = instanceRepository.findAll();
        }
        return ResponseEntity.ok(instances);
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
     * Creates or updates the instance registration.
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
               description = "Creates or updates instance registration. Called every 30s by HeartbeatScheduler.")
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
        instance.setStatus("ACTIVE");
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
    // DEREGISTER
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * DELETE /api/v2/instances/{instanceId}
     * Marks an instance as OFFLINE. Does not delete the record (keeps history).
     */
    @DeleteMapping("/{instanceId}")
    @Transactional
    @Operation(summary = "Deregister an instance",
               description = "Marks the instance as OFFLINE. Record is retained for audit history.")
    public ResponseEntity<Map<String, Object>> deregisterInstance(@PathVariable String instanceId) {
        return instanceRepository.findById(instanceId).map(instance -> {
            instance.setStatus("OFFLINE");
            instanceRepository.save(instance);
            log.info("AuditMesh: instance {} deregistered", instanceId);
            return ResponseEntity.ok(Map.<String, Object>of(
                    "status", "deregistered",
                    "instanceId", instanceId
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
