package com.auditmesh.collector.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

/**
 * AuditMesh v2 — A single node in the hierarchical waterfall call tree.
 */
@Data
@NoArgsConstructor
public class SpanNodeDto {
    private String  spanId;
    private String  parentSpanId;
    private String  eventType;
    private String  functionType;
    private String  businessRequestType;
    private String  className;
    private String  packagePath;
    private String  methodName;
    private String  returnType;
    private String  argumentsJson;
    private String  responseJson;
    private String  exceptionClass;
    private String  exceptionMessage;
    private String  exceptionStackTrace;
    private Long    durationMs;
    private Long    durationNanos;
    private Integer dbQueryCount;
    private Boolean cacheHit;
    private String  errorType;
    private String  createdAt;
    private List<SpanNodeDto> children = new ArrayList<>();
}
