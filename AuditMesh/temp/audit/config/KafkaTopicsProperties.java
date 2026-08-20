package com.topiapi.safephv.common.audit.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter
@Setter
@ConfigurationProperties(prefix = "kafka.topics")
public class KafkaTopicsProperties {

    private String loginEvents   = "login-events-topic";
    private String auditEvents   = "audit-events-topic";
    private String sessionEvents = "session-events-topic";
    private String errorLogEvents = "error-log-events-topic";
}
