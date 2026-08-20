package com.auditmesh.collector.kafka;

import com.auditmesh.collector.dto.AuditEventDto;
import com.auditmesh.collector.service.AuditCollectorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * AuditMesh v2 — Kafka Consumer for audit events.
 *
 * <p>Activated only when {@code spring.kafka.enabled=true}.
 * Uses the custom {@link KafkaConsumerConfig} factory with:
 * <ul>
 *   <li>Manual acknowledgment — commits offset only on successful DB write
 *   <li>Batch listener — processes up to 500 events per poll
 *   <li>DLT routing — failed batches (after retries) go to {@code auditmesh-events.DLT}
 *   <li>Concurrency = 3 — processes 3 partitions in parallel
 * </ul>
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "spring.kafka.enabled", havingValue = "true")
public class AuditEventKafkaConsumer {

    private final AuditCollectorService collectorService;

    @KafkaListener(
            topics            = "${auditmesh.kafka.topic:auditmesh-events}",
            groupId           = "${spring.kafka.consumer.group-id:auditmesh-collector}",
            batch             = "true",
            containerFactory  = "auditKafkaListenerContainerFactory"
    )
    public void consumeBatch(List<AuditEventDto> events, Acknowledgment ack) {
        if (events == null || events.isEmpty()) {
            ack.acknowledge();
            return;
        }

        log.debug("AuditMesh Kafka: received batch of {} event(s)", events.size());
        long start = System.currentTimeMillis();

        try {
            collectorService.ingestBatch(events);
            // Acknowledge ONLY after successful DB write — prevents data loss on failure
            ack.acknowledge();
            log.debug("AuditMesh Kafka: batch of {} committed in {}ms",
                    events.size(), System.currentTimeMillis() - start);
        } catch (Exception ex) {
            // Do NOT acknowledge — Kafka will redeliver based on retry/DLT config
            log.error("AuditMesh Kafka: batch processing failed ({}). Will retry or route to DLT. Error: {}",
                    events.size(), ex.getMessage(), ex);
            throw ex; // Re-throw so Spring Kafka error handler can apply retry/DLT logic
        }
    }
}
