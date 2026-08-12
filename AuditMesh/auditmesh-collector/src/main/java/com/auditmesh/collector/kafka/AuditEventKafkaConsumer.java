package com.auditmesh.collector.kafka;

import com.auditmesh.collector.dto.AuditEventDto;
import com.auditmesh.collector.service.AuditCollectorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * AuditMesh v2 — Kafka Consumer for audit events.
 *
 * <p>Activated only when {@code spring.kafka.enabled=true}.
 * Listens on the configured topic (default: {@code auditmesh-events}).
 *
 * <p>Each Kafka message is a JSON-serialized {@link AuditEventDto}.
 * Batch messages are grouped by the KafkaListenerContainer for efficiency.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "spring.kafka.enabled", havingValue = "true")
public class AuditEventKafkaConsumer {

    private final AuditCollectorService collectorService;

    @KafkaListener(
            topics    = "${auditmesh.kafka.topic:auditmesh-events}",
            groupId   = "${spring.kafka.consumer.group-id:auditmesh-collector}",
            batch     = "true"
    )
    public void consumeBatch(List<AuditEventDto> events) {
        if (events == null || events.isEmpty()) return;
        log.debug("AuditMesh Kafka consumer received batch of {} events", events.size());
        try {
            collectorService.ingestBatch(events);
        } catch (Exception e) {
            log.error("AuditMesh Kafka consumer failed to process batch: {}", e.getMessage(), e);
            // Kafka will retry based on consumer configuration
        }
    }
}
