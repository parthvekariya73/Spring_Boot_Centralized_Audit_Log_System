package com.auditmesh.starter.queue;

import com.auditmesh.starter.config.AuditMeshProperties;
import com.auditmesh.starter.model.AuditEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;

/**
 * Non-blocking async queue worker for publishing AuditMesh events in background batches.
 */
public class AsyncBatchAuditPublisher {

    private static final Logger log = LoggerFactory.getLogger(AsyncBatchAuditPublisher.class);

    private final BlockingQueue<AuditEvent> eventQueue;
    private final ScheduledExecutorService scheduler;
    private final AuditMeshProperties properties;
    private final RestTemplate restTemplate;

    public AsyncBatchAuditPublisher(AuditMeshProperties properties) {
        this.properties = properties;
        this.eventQueue = new ArrayBlockingQueue<>(properties.getQueueCapacity());
        this.scheduler = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "auditmesh-flusher");
            t.setDaemon(true);
            return t;
        });
        this.restTemplate = new RestTemplate();

        // Schedule periodic batch flushing
        this.scheduler.scheduleWithFixedDelay(
                this::flushBatch,
                properties.getFlushIntervalMs(),
                properties.getFlushIntervalMs(),
                TimeUnit.MILLISECONDS
        );
    }

    public void enqueue(AuditEvent event) {
        if (!properties.isEnabled()) {
            return;
        }
        boolean offered = eventQueue.offer(event);
        if (!offered) {
            log.warn("AuditMesh queue full! Dropping audit event for traceId: {}", event.getTraceId());
        }
    }

    private void flushBatch() {
        if (eventQueue.isEmpty()) {
            return;
        }
        List<AuditEvent> batch = new ArrayList<>(properties.getBatchSize());
        eventQueue.drainTo(batch, properties.getBatchSize());

        if (batch.isEmpty()) {
            return;
        }

        try {
            String collectorUrl = properties.getCollectorUrl() + "/api/v1/audit/events/batch";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<List<AuditEvent>> request = new HttpEntity<>(batch, headers);

            restTemplate.postForObject(collectorUrl, request, String.class);
            log.debug("Flushed batch of {} audit events to {}", batch.size(), collectorUrl);
        } catch (Exception e) {
            log.error("Failed to flush audit batch to AuditMesh collector: {}", e.getMessage());
        }
    }

    public void shutdown() {
        try {
            scheduler.shutdown();
            flushBatch(); // Flush remaining events
        } catch (Exception ignored) {
        }
    }
}
