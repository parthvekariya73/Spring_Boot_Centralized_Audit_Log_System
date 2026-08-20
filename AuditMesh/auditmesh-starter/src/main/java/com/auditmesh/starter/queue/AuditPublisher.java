package com.auditmesh.starter.queue;

import com.auditmesh.starter.model.AuditEvent;

/**
 * AuditMesh v2 — Common interface for audit event publishers.
 * Implementations: {@link AsyncBatchAuditPublisher} (HTTP) and {@link KafkaAuditPublisher} (Kafka).
 */
public interface AuditPublisher {

    /**
     * Enqueue an audit event for async delivery.
     * This method must NEVER block the calling thread.
     */
    void enqueue(AuditEvent event);

    /** Total events successfully enqueued since startup. */
    long getTotalEnqueued();

    /** Total events dropped due to queue-full condition. */
    long getTotalDropped();

    /** Total events successfully flushed to collector/broker. */
    long getTotalFlushed();

    /** Current queue depth. */
    int getQueueSize();

    /** Graceful shutdown — drain remaining events before stopping. */
    void shutdown();
}
