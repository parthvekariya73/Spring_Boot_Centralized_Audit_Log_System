package com.auditmesh.collector.security.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * AuditMesh v2 — JWT configuration properties.
 * Prefix: {@code auditmesh.security.jwt}
 */
@Data
@Component
@ConfigurationProperties(prefix = "auditmesh.security.jwt")
public class JwtProperties {

    /** Secret key for signing JWT access tokens (min 256-bit = 32 chars). */
    private String secret = "AuditMeshV2SecretKey2024!!ChangeInProduction!!SecureKey";

    /** Access token expiry in milliseconds (default: 15 minutes). */
    private long accessTokenExpiryMs = 15 * 60 * 1000L;

    /** Refresh token expiry in milliseconds (default: 7 days). */
    private long refreshTokenExpiryMs = 7 * 24 * 60 * 60 * 1000L;

    /** Issuer claim in JWT. */
    private String issuer = "auditmesh-collector";
}
