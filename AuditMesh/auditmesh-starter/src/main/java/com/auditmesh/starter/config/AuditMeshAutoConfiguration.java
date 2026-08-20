package com.auditmesh.starter.config;

import com.auditmesh.starter.aspect.AuditMeshAspect;
import com.auditmesh.starter.filter.AuditMeshFilter;
import com.auditmesh.starter.queue.AuditPublisher;
import com.auditmesh.starter.queue.AsyncBatchAuditPublisher;
import com.auditmesh.starter.queue.KafkaAuditPublisher;
import com.auditmesh.starter.scheduler.HeartbeatScheduler;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.EnableAspectJAutoProxy;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * AuditMesh v2 Spring Boot Auto-Configuration.
 *
 * <p>Transport selection is based on {@code auditmesh.audit.transport}:
 * <ul>
 *   <li>{@code HTTP} (default) — uses {@link AsyncBatchAuditPublisher} (REST POST to collector)
 *   <li>{@code KAFKA} — uses {@link KafkaAuditPublisher} (direct Kafka producer, zero HTTP calls)
 * </ul>
 *
 * <p>All beans are conditional on {@code auditmesh.audit.enabled=true} (default).
 * To disable AuditMesh entirely, set {@code auditmesh.audit.enabled=false}.
 */
@Slf4j
@Configuration
@EnableAspectJAutoProxy
@EnableScheduling
@EnableConfigurationProperties(AuditMeshProperties.class)
@ConditionalOnProperty(prefix = "auditmesh.audit", name = "enabled", havingValue = "true", matchIfMissing = true)
public class AuditMeshAutoConfiguration {

    /**
     * HTTP transport publisher (default).
     * Batches events and POSTs to the collector REST endpoint.
     */
    @Bean(destroyMethod = "shutdown")
    @ConditionalOnProperty(prefix = "auditmesh.audit", name = "transport",
            havingValue = "HTTP", matchIfMissing = true)
    public AuditPublisher httpAuditPublisher(AuditMeshProperties properties) {
        log.info("AuditMesh: using HTTP transport (collectorUrl={})", properties.getCollectorUrl());
        return new AsyncBatchAuditPublisher(properties);
    }

    /**
     * Kafka transport publisher.
     * Produces events directly to the Kafka topic — zero HTTP calls to the collector.
     * Activate by setting {@code auditmesh.audit.transport=KAFKA}.
     */
    @Bean(destroyMethod = "shutdown")
    @ConditionalOnProperty(prefix = "auditmesh.audit", name = "transport", havingValue = "KAFKA")
    public AuditPublisher kafkaAuditPublisher(AuditMeshProperties properties) {
        log.info("AuditMesh: using KAFKA transport (topic={} servers={})",
                properties.getKafkaTopic(), properties.getKafkaBootstrapServers());
        return new KafkaAuditPublisher(properties);
    }

    /** HTTP filter — captures every incoming request/response as a root trace event. */
    @Bean
    public AuditMeshFilter auditMeshFilter(AuditPublisher publisher,
                                           AuditMeshProperties properties) {
        return new AuditMeshFilter(publisher, properties);
    }

    /** AOP aspect — captures method execution spans for @Auditable beans. */
    @Bean
    public AuditMeshAspect auditMeshAspect(AuditPublisher publisher,
                                           AuditMeshProperties properties) {
        return new AuditMeshAspect(publisher, properties);
    }

    /** Heartbeat scheduler — keeps instance registration alive in the collector. */
    @Bean
    @ConditionalOnProperty(prefix = "auditmesh.audit", name = "heartbeat-enabled",
            havingValue = "true", matchIfMissing = true)
    public HeartbeatScheduler heartbeatScheduler(AuditPublisher publisher,
                                                 AuditMeshProperties properties) {
        return new HeartbeatScheduler(publisher, properties);
    }
}
