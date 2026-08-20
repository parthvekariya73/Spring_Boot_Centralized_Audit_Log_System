package com.topiapi.safephv.common.audit.kafka;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.topiapi.safephv.common.audit.config.KafkaTopicsProperties;
import com.topiapi.safephv.common.audit.event.AuditEventData;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Component;

import java.util.concurrent.CompletableFuture;

@Slf4j
@Component
@ConditionalOnProperty(name = "spring.kafka.enabled", havingValue = "true", matchIfMissing = false)
public class AuditKafkaProducer {

    private final KafkaTemplate<String, String> auditKafkaTemplate;
    private final KafkaTopicsProperties kafkaTopicsProperties;
    private final ObjectMapper objectMapper;

    public AuditKafkaProducer(@Qualifier("auditKafkaTemplate") KafkaTemplate<String, String> auditKafkaTemplate,
                              KafkaTopicsProperties kafkaTopicsProperties,
                              ObjectMapper objectMapper) {
        this.auditKafkaTemplate    = auditKafkaTemplate;
        this.kafkaTopicsProperties = kafkaTopicsProperties;
        this.objectMapper          = objectMapper;
    }

    public void publishAuditEvent(AuditEventData data) {
        String topic = kafkaTopicsProperties.getAuditEvents();
        String key   = buildKey(data);
        String payload;

        try {
            payload = objectMapper.writeValueAsString(data);
        } catch (JsonProcessingException ex) {
            log.error("Failed to serialize audit event: {}", ex.getMessage(), ex);
            return;
        }

        CompletableFuture<SendResult<String, String>> future =
                auditKafkaTemplate.send(topic, key, payload);

        future.whenComplete((result, ex) -> {
            if (ex != null) {
                log.error("Failed to publish audit event to Kafka topic '{}' key='{}': {}",
                        topic, key, ex.getMessage(), ex);
            } else {
                log.debug("Audit event published to topic='{}' partition={} offset={}",
                        topic,
                        result.getRecordMetadata().partition(),
                        result.getRecordMetadata().offset());
            }
        });
    }

    private String buildKey(AuditEventData data) {
        if (data.getUserId() != null) return "user-" + data.getUserId();
        return "audit";
    }
}
