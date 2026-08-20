package com.auditmesh.collector.security.service;

import com.auditmesh.collector.security.config.JwtProperties;
import com.auditmesh.collector.security.dto.LoginRequest;
import com.auditmesh.collector.security.dto.RefreshTokenRequest;
import com.auditmesh.collector.security.dto.TokenResponse;
import com.auditmesh.collector.security.entity.RefreshTokenEntity;
import com.auditmesh.collector.security.entity.UserEntity;
import com.auditmesh.collector.security.repository.RefreshTokenRepository;
import com.auditmesh.collector.security.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * AuditMesh v2 — Authentication Service.
 * Handles login, token refresh, and logout.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager   authenticationManager;
    private final JwtTokenService         jwtTokenService;
    private final UserRepository          userRepository;
    private final RefreshTokenRepository  refreshTokenRepository;
    private final JwtProperties           jwtProperties;
    private final RoleService             roleService;


    // ── Login ──────────────────────────────────────────────────────────────────

    @Transactional
    public TokenResponse login(LoginRequest request, HttpServletRequest httpRequest) {
        try {
            Authentication auth = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
            );
            UserDetails userDetails = (UserDetails) auth.getPrincipal();
            UserEntity user = userRepository.findByUsername(userDetails.getUsername())
                    .orElseThrow(() -> new BadCredentialsException("User not found."));

            if (user.isLocked()) {
                throw new LockedException("Account is locked. Contact administrator.");
            }

            // Update last login timestamp
            userRepository.updateLastLogin(user.getUserId(), Instant.now());

            String role = roleService.getRoleNameById(user.getRoleId());
            String accessToken = jwtTokenService.generateAccessToken(
                    user.getUsername(),
                    Map.of("role", role, "userId", user.getUserId())
            );
            String refreshToken = createRefreshToken(user, httpRequest);

            log.info("User '{}' logged in from ip={}", user.getUsername(),
                    httpRequest.getRemoteAddr());

            return TokenResponse.builder()
                    .accessToken(accessToken)
                    .refreshToken(refreshToken)
                    .tokenType("Bearer")
                    .expiresIn(jwtProperties.getAccessTokenExpiryMs() / 1000)
                    .username(user.getUsername())
                    .role(role)
                    .userId(user.getUserId())
                    .build();

        } catch (AuthenticationException ex) {
            log.warn("Login failed for user '{}': {}", request.getUsername(), ex.getMessage());
            throw ex;
        }
    }

    // ── Refresh Token ──────────────────────────────────────────────────────────

    @Transactional
    public TokenResponse refresh(RefreshTokenRequest request) {
        RefreshTokenEntity stored = refreshTokenRepository
                .findByTokenAndRevokedFalse(request.getRefreshToken())
                .orElseThrow(() -> new BadCredentialsException("Invalid or expired refresh token."));

        if (stored.getExpiresAt().isBefore(Instant.now())) {
            refreshTokenRepository.revokeByToken(stored.getToken());
            throw new BadCredentialsException("Refresh token has expired. Please login again.");
        }

        // Rotate: revoke old, issue new refresh token
        refreshTokenRepository.revokeByToken(stored.getToken());

        UserEntity user = userRepository.findById(stored.getUserId())
                .orElseThrow(() -> new BadCredentialsException("User not found."));

        String role = roleService.getRoleNameById(user.getRoleId());
        String newAccessToken = jwtTokenService.generateAccessToken(
                user.getUsername(),
                Map.of("role", role, "userId", user.getUserId())
        );
        String newRefreshToken = createRefreshToken(user, null);

        log.debug("Tokens refreshed for user='{}'", user.getUsername());

        return TokenResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .tokenType("Bearer")
                .expiresIn(jwtProperties.getAccessTokenExpiryMs() / 1000)
                .username(user.getUsername())
                .role(role)
                .userId(user.getUserId())
                .build();
    }

    // ── Logout ─────────────────────────────────────────────────────────────────

    @Transactional
    public void logout(String refreshToken) {
        refreshTokenRepository.findByTokenAndRevokedFalse(refreshToken)
                .ifPresent(t -> {
                    refreshTokenRepository.revokeByToken(t.getToken());
                    log.info("Logout: revoked refresh token for userId={}", t.getUserId());
                });
    }

    // ── Helpers ────────────────────────────────────────────────────────────────

    private String createRefreshToken(UserEntity user, HttpServletRequest httpRequest) {
        String token = UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        RefreshTokenEntity rt = RefreshTokenEntity.builder()
                .userId(user.getUserId())
                .token(token)
                .expiresAt(Instant.now().plusMillis(jwtProperties.getRefreshTokenExpiryMs()))
                .revoked(false)
                .deviceInfo(httpRequest != null ? httpRequest.getHeader("User-Agent") : null)
                .ipAddress(httpRequest != null ? httpRequest.getRemoteAddr() : null)
                .build();
        refreshTokenRepository.save(rt);
        return token;
    }


}
