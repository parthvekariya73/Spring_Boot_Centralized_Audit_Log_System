package com.auditmesh.collector.security.controller;

import com.auditmesh.collector.security.dto.LoginRequest;
import com.auditmesh.collector.security.dto.RefreshTokenRequest;
import com.auditmesh.collector.security.dto.TokenResponse;
import com.auditmesh.collector.security.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * AuditMesh v2 — Authentication REST Controller.
 *
 * <p>All endpoints under /api/v2/auth are public (no JWT required) except /me.
 */
@Slf4j
@RestController
@RequestMapping("/api/v2/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    /**
     * POST /api/v2/auth/login
     * Authenticate and receive access + refresh tokens.
     */
    @PostMapping("/login")
    public ResponseEntity<TokenResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        TokenResponse token = authService.login(request, httpRequest);
        return ResponseEntity.ok(token);
    }

    /**
     * POST /api/v2/auth/refresh
     * Exchange a valid refresh token for a new access token (rotates refresh token).
     */
    @PostMapping("/refresh")
    public ResponseEntity<TokenResponse> refresh(
            @Valid @RequestBody RefreshTokenRequest request) {
        TokenResponse token = authService.refresh(request);
        return ResponseEntity.ok(token);
    }

    /**
     * POST /api/v2/auth/logout
     * Revoke the provided refresh token.
     */
    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(
            @Valid @RequestBody RefreshTokenRequest request) {
        authService.logout(request.getRefreshToken());
        return ResponseEntity.ok(Map.of("message", "Logged out successfully."));
    }

    /**
     * GET /api/v2/auth/me
     * Returns current authenticated user info (requires valid JWT).
     */
    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(Map.of(
                "username",   userDetails.getUsername(),
                "roles",      userDetails.getAuthorities().stream()
                                  .map(a -> a.getAuthority().replace("ROLE_", ""))
                                  .toList()
        ));
    }
}
