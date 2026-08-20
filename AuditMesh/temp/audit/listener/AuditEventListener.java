package com.topiapi.safephv.common.audit.listener;

import com.topiapi.safephv.common.audit.event.AuditEvent;
import com.topiapi.safephv.common.audit.kafka.AuditKafkaProducer;
import com.topiapi.safephv.common.audit.service.AuditService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class AuditEventListener {

    private final AuditService auditService;
    private final AuditKafkaProducer auditKafkaProducer;

    public AuditEventListener(AuditService auditService, ObjectProvider<AuditKafkaProducer> auditKafkaProducerProvider) {
        this.auditService = auditService;
        this.auditKafkaProducer = auditKafkaProducerProvider.getIfAvailable();
    }

    @Async("auditTaskExecutor")
    @EventListener
    public void onAuditEvent(AuditEvent event) {
        try {
            auditService.save(event.getData());
        } catch (Exception ex) {
            log.error("Failed to persist audit log entry: {}", ex.getMessage(), ex);
        }

        if (auditKafkaProducer != null) {
            try {
                auditKafkaProducer.publishAuditEvent(event.getData());
            } catch (Exception ex) {
                log.error("Failed to publish audit event to Kafka: {}", ex.getMessage(), ex);
            }
        }
    }
}