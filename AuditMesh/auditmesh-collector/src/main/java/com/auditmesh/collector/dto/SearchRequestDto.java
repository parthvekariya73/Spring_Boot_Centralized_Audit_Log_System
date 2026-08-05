package com.auditmesh.collector.dto;

public class SearchRequestDto {
    private String applicationName;
    private String httpMethod;
    private String url;
    private Integer statusCode;
    private Long minDurationMs;
    private Long maxDurationMs;

    private int page = 0;
    private int size = 25;

    // Getters and Setters
    public String getApplicationName() { return applicationName; }
    public void setApplicationName(String applicationName) { this.applicationName = applicationName; }

    public String getHttpMethod() { return httpMethod; }
    public void setHttpMethod(String httpMethod) { this.httpMethod = httpMethod; }

    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }

    public Integer getStatusCode() { return statusCode; }
    public void setStatusCode(Integer statusCode) { this.statusCode = statusCode; }

    public Long getMinDurationMs() { return minDurationMs; }
    public void setMinDurationMs(Long minDurationMs) { this.minDurationMs = minDurationMs; }

    public Long getMaxDurationMs() { return maxDurationMs; }
    public void setMaxDurationMs(Long maxDurationMs) { this.maxDurationMs = maxDurationMs; }

    public int getPage() { return page; }
    public void setPage(int page) { this.page = page; }

    public int getSize() { return size; }
    public void setSize(int size) { this.size = size; }
}
