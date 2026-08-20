package com.auditmesh.collector.security.config;

import com.auditmesh.collector.security.filter.JwtAuthenticationFilter;
import com.auditmesh.collector.security.service.UserDetailsServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * AuditMesh v2 — Spring Security configuration.
 *
 * <p>Role hierarchy:
 * <ul>
 *   <li>ADMIN    — full access (user mgmt, all data, operations)
 *   <li>OPERATOR — instance management + read all data (no user mgmt)
 *   <li>VIEWER   — read-only (traces, analytics, instances)
 * </ul>
 *
 * <p>Public endpoints (no auth required):
 * <ul>
 *   <li>POST  /api/v2/auth/**         — login, refresh, register
 *   <li>POST  /api/v2/audit/events/** — internal service ingestion
 *   <li>POST  /api/v2/instances/heartbeat — internal heartbeat
 *   <li>GET   /actuator/health        — health check
 * </ul>
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;
    private final UserDetailsServiceImpl  userDetailsService;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // ── Public endpoints (internal service-to-service) ──────────────────
                        .requestMatchers(HttpMethod.POST,  "/api/v2/auth/**").permitAll()
                        .requestMatchers(HttpMethod.POST,  "/api/v2/audit/events/**").permitAll()
                        .requestMatchers(HttpMethod.POST,  "/api/v2/instances/heartbeat").permitAll()
                        .requestMatchers(HttpMethod.GET,   "/actuator/health").permitAll()
                        .requestMatchers(HttpMethod.GET,   "/actuator/info").permitAll()
                        .requestMatchers("/actuator/prometheus").permitAll()

                        // ── Instance management ────────────────────────────────────────────
                        .requestMatchers(HttpMethod.DELETE, "/api/v2/instances/**")
                            .hasAnyRole("ADMIN", "OPERATOR")
                        .requestMatchers(HttpMethod.GET,    "/api/v2/instances/**")
                            .hasAnyRole("ADMIN", "OPERATOR", "VIEWER")

                        // ── Trace & Analytics (read-only for VIEWER) ───────────────────────
                        .requestMatchers(HttpMethod.GET, "/api/v2/audit/**")
                            .hasAnyRole("ADMIN", "OPERATOR", "VIEWER")
                        .requestMatchers(HttpMethod.POST, "/api/v2/audit/import/**")
                            .hasAnyRole("ADMIN", "OPERATOR")

                        // ── Admin-only ─────────────────────────────────────────────────────
                        .requestMatchers("/api/v2/auth/users/**").hasRole("ADMIN")

                        // ── Everything else requires authentication ─────────────────────────
                        .anyRequest().authenticated()
                )
                .authenticationProvider(authenticationProvider())
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(10);
    }
}
