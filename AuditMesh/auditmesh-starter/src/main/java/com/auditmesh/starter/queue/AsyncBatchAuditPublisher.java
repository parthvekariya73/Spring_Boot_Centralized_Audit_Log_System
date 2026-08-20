package com.auditmesh.starter.queue;

import com.auditmesh.starter.config.AuditMeshProperties;
import com.auditmesh.starter.model.AuditEvent;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicLong;

/**
 * AuditMesh v2 — Non-blocking async queue worker.
 *
 * <p>Uses an {@link ArrayBlockingQueue} as a high-throughput ring buffer with overflow
 * protection. Events are batched and flushed to the AuditMesh Collector via HTTP POST
 * (or Kafka when {@code auditmesh.audit.transport=KAFKA}).
 */
public class AsyncBatchAuditPublisher implements AuditPublisher {

    private static final Logger log = LoggerFactory.getLogger(AsyncBatchAuditPublisher.class);

    private final BlockingQueue<AuditEvent> eventQueue;
    private final ScheduledExecutorService scheduler;
    private final AuditMeshProperties properties;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    /** Metrics counters */
    private final AtomicLong totalEnqueued = new AtomicLong(0);
    private final AtomicLong totalDropped = new AtomicLong(0);
    private final AtomicLong totalFlushed = new AtomicLong(0);

    public AsyncBatchAuditPublisher(AuditMeshProperties properties) {
        this.properties = properties;
        this.eventQueue = new ArrayBlockingQueue<>(properties.getRingBufferSize());
        this.scheduler = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "auditmesh-flusher");
            t.setDaemon(true);
            return t;
        });
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        this.objectMapper = new ObjectMapper()
                .registerModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

        // Schedule periodic batch flushing
        this.scheduler.scheduleWithFixedDelay(
                this::flushBatch,
                properties.getFlushIntervalMs(),
                properties.getFlushIntervalMs(),
                TimeUnit.MILLISECONDS
        );

        log.info("AuditMesh v2 publisher started | ringBuffer={} batchSize={} flushInterval={}ms transport={}",
                properties.getRingBufferSize(),
                properties.getBatchSize(),
                properties.getFlushIntervalMs(),
                properties.getTransport());
    }

    /**
     * Enqueue an audit event for async publishing.
     * This method NEVER blocks the calling thread.
     */
    public void enqueue(AuditEvent event) {
        if (!properties.isEnabled() || event == null) {
            return;
        }
        boolean offered = eventQueue.offer(event);
        if (offered) {
            totalEnqueued.incrementAndGet();
        } else {
            long dropped = totalDropped.incrementAndGet();
            if (dropped % 1000 == 1) {
                log.warn("AuditMesh queue full — dropping events! Total dropped: {}. Consider increasing ringBufferSize or reducing flushIntervalMs.", dropped);
            }
        }
    }

    /** Drain and flush a batch of events to the collector. */
    private void flushBatch() {
        try {
            if (eventQueue == null || eventQueue.isEmpty()) {
                return;
            }

            List<AuditEvent> batch = new ArrayList<>(properties.getBatchSize());
            eventQueue.drainTo(batch, properties.getBatchSize());

            if (batch.isEmpty()) {
                return;
            }

            boolean success = sendWithRetry(batch, 1);
            if (success) {
                totalFlushed.addAndGet(batch.size());
            } else {
                log.error("AuditMesh: failed to flush batch of {} events after retries. Events lost.", batch.size());
            }
        } catch (Throwable t) {
            log.error("AuditMesh: unexpected error in flusher thread: {}", t.getMessage(), t);
        }
    }

    /** Send batch with exponential backoff retry (max 3 attempts). */
    private boolean sendWithRetry(List<AuditEvent> batch, int attempt) {
        if (attempt > 3) {
            return false;
        }
        try {
            sendViaHttp(batch);
            return true;
        } catch (Throwable e) {
            long delayMs = (long) Math.pow(2, attempt) * 200L;
            log.warn("AuditMesh flush attempt {} failed: {} (collectorUrl={}). Retrying in {}ms...", attempt, e.getMessage(), properties.getCollectorUrl(), delayMs);
            try {
                Thread.sleep(delayMs);
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                return false;
            }
            return sendWithRetry(batch, attempt + 1);
        }
    }

    private void sendViaHttp(List<AuditEvent> batch) throws Exception {
        String baseUrl = properties.getCollectorUrl() != null ? properties.getCollectorUrl().replaceAll("/+$", "") : "http://localhost:8085";
        String collectorUrl = baseUrl + "/api/v2/audit/events/batch";
        String jsonPayload = objectMapper.writeValueAsString(batch);

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(collectorUrl))
                .header("Content-Type", "application/json")
                .timeout(Duration.ofSeconds(10))
                .POST(HttpRequest.BodyPublishers.ofString(jsonPayload))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() >= 200 && response.statusCode() < 300) {
            log.info("AuditMesh: flushed {} event(s) to {}", batch.size(), collectorUrl);
        } else {
            throw new RuntimeException("Collector returned status " + response.statusCode() + ": " + response.body());
        }
    }

    /** Queue metrics for monitoring / actuator exposure. */
    public long getTotalEnqueued() { return totalEnqueued.get(); }
    public long getTotalDropped()  { return totalDropped.get(); }
    public long getTotalFlushed()  { return totalFlushed.get(); }
    public int  getQueueSize()     { return eventQueue.size(); }

    /** Graceful shutdown — drain remaining events before stopping. */
    public void shutdown() {
        log.info("AuditMesh publisher shutting down... Draining remaining events.");
        try {
            scheduler.shutdown();
            if (!scheduler.awaitTermination(5, TimeUnit.SECONDS)) {
                scheduler.shutdownNow();
            }
            flushBatch(); // Final drain
            log.info("AuditMesh publisher stopped. enqueued={} flushed={} dropped={}",
                    totalEnqueued.get(), totalFlushed.get(), totalDropped.get());
        } catch (Exception ignored) {
        }
    }
}
