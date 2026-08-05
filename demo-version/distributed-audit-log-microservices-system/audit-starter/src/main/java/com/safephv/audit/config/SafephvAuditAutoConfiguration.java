package com.safephv.audit.config;

import com.safephv.audit.aspect.SafephvAuditAspect;
import com.safephv.audit.filter.SafephvAuditFilter;
import com.safephv.audit.queue.AsyncBatchAuditPublisher;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.context.annotation.EnableAspectJAutoProxy;

@Configuration
@EnableAspectJAutoProxy
@EnableConfigurationProperties(SafephvAuditProperties.class)
@ConditionalOnProperty(prefix = "safephv.audit", name = "enabled", havingValue = "true", matchIfMissing = true)
public class SafephvAuditAutoConfiguration {

    @Bean(destroyMethod = "shutdown")
    public AsyncBatchAuditPublisher asyncBatchAuditPublisher(SafephvAuditProperties properties) {
        return new AsyncBatchAuditPublisher(properties);
    }

    @Bean
    public SafephvAuditFilter safephvAuditFilter(AsyncBatchAuditPublisher publisher, SafephvAuditProperties properties) {
        return new SafephvAuditFilter(publisher, properties);
    }

    @Bean
    public SafephvAuditAspect safephvAuditAspect(AsyncBatchAuditPublisher publisher, SafephvAuditProperties properties) {
        return new SafephvAuditAspect(publisher, properties);
    }
}
