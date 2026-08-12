package com.auditmesh.collector.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * AuditMesh v2 — Hourly statistics for the error rate timeline chart.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class HourlyStatDto {
    private String hour;    // ISO-8601 truncated to hour
    private long   total;
    private long   errors;
    private double errorRatePct;
}
