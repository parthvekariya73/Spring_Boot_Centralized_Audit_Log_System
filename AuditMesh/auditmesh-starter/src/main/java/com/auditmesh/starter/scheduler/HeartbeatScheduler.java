package com.auditmesh.starter.scheduler;

import com.auditmesh.starter.config.AuditMeshProperties;
import com.auditmesh.starter.model.AuditEvent;
import com.auditmesh.starter.model.EventType;
import com.auditmesh.starter.queue.AsyncBatchAuditPublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.ContextRefreshedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * AuditMesh v2 Heartbeat Scheduler.
 *
 * Periodically sends a HEARTBEAT event to the collector so the dashboard can
 * show this instance as ACTIVE with up-to-date last-seen timestamps.
 */
public class HeartbeatScheduler {

    private static final Logger log = LoggerFactory.getLogger(HeartbeatScheduler.class);

    private final AsyncBatchAuditPublisher publisher;
    private final AuditMeshProperties properties;

    public HeartbeatScheduler(AsyncBatchAuditPublisher publisher, AuditMeshProperties properties) {
        this.publisher  = publisher;
        this.properties = properties;
    }

    @EventListener(ContextRefreshedEvent.class)
    public void onStartup() {
        sendHeartbeat();
    }

    @Scheduled(fixedDelayString = "${auditmesh.audit.heartbeat-interval-ms:30000}")
    public void sendHeartbeat() {
        if (!properties.isEnabled() || !properties.isHeartbeatEnabled()) {
            return;
        }
        AuditEvent heartbeat = new AuditEvent();
        heartbeat.setApplicationName(properties.getApplicationName());
        heartbeat.setApplicationVersion(properties.getApplicationVersion());
        heartbeat.setInstanceId(properties.getInstanceId());
        heartbeat.setEnvironment(properties.getEnvironment());
        heartbeat.setEventType(EventType.HEARTBEAT);
        publisher.enqueue(heartbeat);
        log.info("AuditMesh: heartbeat enqueued for app={} instance={}", properties.getApplicationName(), properties.getInstanceId());
    }
}
