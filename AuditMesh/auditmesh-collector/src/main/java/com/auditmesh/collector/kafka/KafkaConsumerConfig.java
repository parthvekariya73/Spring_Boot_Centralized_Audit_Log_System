package com.auditmesh.collector.kafka;

import com.auditmesh.collector.dto.AuditEventDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.ConcurrentKafkaListenerContainerFactory;
import org.springframework.kafka.core.*;
import org.springframework.kafka.listener.ContainerProperties;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.support.serializer.ErrorHandlingDeserializer;
import org.springframework.kafka.support.serializer.JsonDeserializer;
import org.springframework.util.backoff.FixedBackOff;

import java.util.HashMap;
import java.util.Map;

/**
 * AuditMesh v2 — Production-grade Kafka Consumer Configuration.
 *
 * <p>Features:
 * <ul>
 *   <li>Manual acknowledgment (MANUAL_IMMEDIATE) — commit only on success
 *   <li>Batch listener — drain up to 500 events per poll cycle
 *   <li>Dead Letter Topic (DLT) — failed messages go to {@code auditmesh-events.DLT}
 *   <li>Fixed backoff retry — 3 attempts with 2s interval before DLT
 *   <li>Concurrency = 3 partitions (configurable)
 * </ul>
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
@ConditionalOnProperty(name = "spring.kafka.enabled", havingValue = "true")
public class KafkaConsumerConfig {

    @Value("${spring.kafka.bootstrap-servers:localhost:9092}")
    private String bootstrapServers;

    @Value("${spring.kafka.consumer.group-id:auditmesh-collector}")
    private String groupId;

    @Value("${auditmesh.kafka.consumer.concurrency:3}")
    private int concurrency;

    @Value("${auditmesh.kafka.consumer.max-poll-records:500}")
    private int maxPollRecords;

    private final KafkaTemplate<String, String> kafkaTemplate;

    @Bean
    public ConsumerFactory<String, AuditEventDto> auditEventConsumerFactory() {
        Map<String, Object> props = new HashMap<>();
        props.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG,  bootstrapServers);
        props.put(ConsumerConfig.GROUP_ID_CONFIG,           groupId);
        props.put(ConsumerConfig.AUTO_OFFSET_RESET_CONFIG,  "earliest");
        props.put(ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG, false); // Manual ack
        props.put(ConsumerConfig.MAX_POLL_RECORDS_CONFIG,   maxPollRecords);
        props.put(ConsumerConfig.FETCH_MIN_BYTES_CONFIG,    1024);  // Min 1KB per poll
        props.put(ConsumerConfig.FETCH_MAX_WAIT_MS_CONFIG,  500);   // Max 500ms wait

        // Error-handling deserializer wraps Json deserializer for resilience
        props.put(ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG,   ErrorHandlingDeserializer.class);
        props.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, ErrorHandlingDeserializer.class);
        props.put(ErrorHandlingDeserializer.KEY_DESERIALIZER_CLASS,   StringDeserializer.class);
        props.put(ErrorHandlingDeserializer.VALUE_DESERIALIZER_CLASS, JsonDeserializer.class);
        props.put(JsonDeserializer.VALUE_DEFAULT_TYPE, AuditEventDto.class.getName());
        props.put(JsonDeserializer.TRUSTED_PACKAGES, "com.auditmesh.*");
        props.put(JsonDeserializer.USE_TYPE_INFO_HEADERS, false);

        return new DefaultKafkaConsumerFactory<>(props);
    }

    @Bean
    public ConcurrentKafkaListenerContainerFactory<String, AuditEventDto> auditKafkaListenerContainerFactory(
            ConsumerFactory<String, AuditEventDto> consumerFactory) {

        ConcurrentKafkaListenerContainerFactory<String, AuditEventDto> factory =
                new ConcurrentKafkaListenerContainerFactory<>();

        factory.setConsumerFactory(consumerFactory);
        factory.setConcurrency(concurrency);
        factory.setBatchListener(true);

        // Manual immediate acknowledgment — commit only after successful processing
        factory.getContainerProperties().setAckMode(ContainerProperties.AckMode.MANUAL_IMMEDIATE);

        // Dead Letter Topic error handler — 3 retries with 2s fixed backoff
        DeadLetterPublishingRecoverer recoverer = new DeadLetterPublishingRecoverer(kafkaTemplate,
                (record, ex) -> {
                    log.error("AuditMesh Kafka: message sent to DLT. topic={} offset={} reason={}",
                            record.topic(), record.offset(), ex.getMessage());
                    return new org.apache.kafka.common.TopicPartition(record.topic() + ".DLT", 0);
                });

        DefaultErrorHandler errorHandler = new DefaultErrorHandler(
                recoverer,
                new FixedBackOff(2000L, 3L) // 2s interval, 3 retries
        );
        errorHandler.addNotRetryableExceptions(IllegalArgumentException.class);

        factory.setCommonErrorHandler(errorHandler);

        return factory;
    }
}
