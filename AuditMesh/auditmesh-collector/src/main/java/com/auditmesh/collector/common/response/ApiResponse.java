package com.auditmesh.collector.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

/**
 * AuditMesh v2 — Unified API response envelope.
 *
 * <pre>
 * {
 *   "success":   true,
 *   "message":   "Fetched successfully.",
 *   "data":      { ... },
 *   "meta":      { ... },
 *   "requestId": "abc123",
 *   "timestamp": "2024-01-01T00:00:00Z"
 * }
 * </pre>
 */
@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

    private final boolean  success;
    private final String   message;
    private final T        data;
    private final Meta     meta;
    private final String   requestId;
    private final Instant  timestamp;

    // ── Factory Methods ────────────────────────────────────────────────────────

    public static <T> ApiResponse<T> success(String message, T data) {
        return ApiResponse.<T>builder()
                .success(true)
                .message(message)
                .data(data)
                .timestamp(Instant.now())
                .build();
    }

    public static <T> ApiResponse<T> success(String message, T data, Meta meta) {
        return ApiResponse.<T>builder()
                .success(true)
                .message(message)
                .data(data)
                .meta(meta)
                .timestamp(Instant.now())
                .build();
    }

    public static <T> ApiResponse<T> success(String message, T data, String requestId) {
        return ApiResponse.<T>builder()
                .success(true)
                .message(message)
                .data(data)
                .requestId(requestId)
                .timestamp(Instant.now())
                .build();
    }

    public static <T> ApiResponse<T> success(String message, T data, Meta meta, String requestId) {
        return ApiResponse.<T>builder()
                .success(true)
                .message(message)
                .data(data)
                .meta(meta)
                .requestId(requestId)
                .timestamp(Instant.now())
                .build();
    }

    public static <T> ApiResponse<T> error(String message) {
        return ApiResponse.<T>builder()
                .success(false)
                .message(message)
                .timestamp(Instant.now())
                .build();
    }

    public static <T> ApiResponse<T> error(String message, String requestId) {
        return ApiResponse.<T>builder()
                .success(false)
                .message(message)
                .requestId(requestId)
                .timestamp(Instant.now())
                .build();
    }
}
