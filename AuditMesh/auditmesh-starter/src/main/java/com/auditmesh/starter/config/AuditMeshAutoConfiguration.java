package com.auditmesh.starter.config;

import com.auditmesh.starter.aspect.AuditMeshAspect;
import com.auditmesh.starter.filter.AuditMeshFilter;
import com.auditmesh.starter.queue.AsyncBatchAuditPublisher;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.EnableAspectJAutoProxy;

@Configuration
@EnableAspectJAutoProxy
@EnableConfigurationProperties(AuditMeshProperties.class)
@ConditionalOnProperty(prefix = "auditmesh.audit", name = "enabled", havingValue = "true", matchIfMissing = true)
public class AuditMeshAutoConfiguration {

    @Bean(destroyMethod = "shutdown")
    public AsyncBatchAuditPublisher asyncBatchAuditPublisher(AuditMeshProperties properties) {
        return new AsyncBatchAuditPublisher(properties);
    }

    @Bean
    public AuditMeshFilter auditMeshFilter(AsyncBatchAuditPublisher publisher, AuditMeshProperties properties) {
        return new AuditMeshFilter(publisher, properties);
    }

    @Bean
    public AuditMeshAspect auditMeshAspect(AsyncBatchAuditPublisher publisher, AuditMeshProperties properties) {
        return new AuditMeshAspect(publisher, properties);
    }
}
