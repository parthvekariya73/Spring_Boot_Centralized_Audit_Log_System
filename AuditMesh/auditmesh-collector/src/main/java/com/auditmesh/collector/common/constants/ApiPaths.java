package com.auditmesh.collector.common.constants;

/**
 * AuditMesh v2 — Centralized API path constants.
 */
public final class ApiPaths {

    private ApiPaths() {}

    public static final String V2          = "/api/v2";
    public static final String AUTH        = V2 + "/auth";
    public static final String INSTANCES   = V2 + "/instances";
    public static final String AUDIT       = V2 + "/audit";
    public static final String ANALYTICS   = AUDIT + "/analytics";
    public static final String EVENTS      = AUDIT + "/events";
    public static final String IMPORT      = AUDIT + "/import";
}
