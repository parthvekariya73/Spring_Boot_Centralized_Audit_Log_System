package com.auditmesh.collector.common.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * AuditMesh v2 — Entity status codes (aligned with code-layer-generator standard).
 */
@Getter
@RequiredArgsConstructor
public enum StatusCode {

    ACTIVE(1,   "ACTIVE"),
    INACTIVE(0, "INACTIVE"),
    OFFLINE(0,  "OFFLINE"),
    DELETED(9,  "DELETED");

    private final int    code;
    private final String label;

    public static StatusCode fromCode(int code) {
        for (StatusCode s : values()) {
            if (s.code == code) return s;
        }
        return INACTIVE;
    }

    public boolean isActive() {
        return this == ACTIVE;
    }

    public boolean isDeleted() {
        return this == DELETED;
    }
}
