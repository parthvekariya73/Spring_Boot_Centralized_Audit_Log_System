package com.auditmesh.starter.config;

import com.auditmesh.starter.aspect.AuditMeshAspect;
import com.auditmesh.starter.filter.AuditMeshFilter;
import com.auditmesh.starter.queue.AsyncBatchAuditPublisher;
import com.auditmesh.starter.scheduler.HeartbeatScheduler;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.EnableAspectJAutoProxy;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * AuditMesh v2 Spring Boot Auto-Configuration.
 *
 * <p>All beans are conditional on {@code auditmesh.audit.enabled=true} (default).
 * To disable AuditMesh entirely, set {@code auditmesh.audit.enabled=false}.
 */
@Configuration
@EnableAspectJAutoProxy
@EnableScheduling
@EnableConfigurationProperties(AuditMeshProperties.class)
@ConditionalOnProperty(prefix = "auditmesh.audit", name = "enabled", havingValue = "true", matchIfMissing = true)
public class AuditMeshAutoConfiguration {

    /**
     * The non-blocking ring-buffer publisher that ships events to the collector.
     * Registered with destroyMethod="shutdown" for graceful drain on app stop.
     */
    @Bean(destroyMethod = "shutdown")
    public AsyncBatchAuditPublisher asyncBatchAuditPublisher(AuditMeshProperties properties) {
        return new AsyncBatchAuditPublisher(properties);
    }

    /** HTTP filter — captures every incoming request/response span. */
    @Bean
    public AuditMeshFilter auditMeshFilter(AsyncBatchAuditPublisher publisher,
                                           AuditMeshProperties properties) {
        return new AuditMeshFilter(publisher, properties);
    }

    /** AOP aspect — captures method execution spans for @Auditable beans. */
    @Bean
    public AuditMeshAspect auditMeshAspect(AsyncBatchAuditPublisher publisher,
                                           AuditMeshProperties properties) {
        return new AuditMeshAspect(publisher, properties);
    }

    /** Heartbeat scheduler — keeps instance registration alive. */
    @Bean
    @ConditionalOnProperty(prefix = "auditmesh.audit", name = "heartbeat-enabled", havingValue = "true", matchIfMissing = true)
    public HeartbeatScheduler heartbeatScheduler(AsyncBatchAuditPublisher publisher,
                                                 AuditMeshProperties properties) {
        return new HeartbeatScheduler(publisher, properties);
    }
}
