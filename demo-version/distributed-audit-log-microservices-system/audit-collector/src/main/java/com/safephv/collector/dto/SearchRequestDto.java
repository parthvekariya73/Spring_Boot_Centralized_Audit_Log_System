package com.safephv.collector.dto;

public class SearchRequestDto {
    private String applicationName;
    private String instanceId;
    private String httpMethod;
    private String url;
    private Integer statusCode;
    private Long minDurationMs;
    private Long maxDurationMs;
    private int pageNum = 0;
    private int pageSize = 20;

    // Getters and Setters
    public String getApplicationName() { return applicationName; }
    public void setApplicationName(String applicationName) { this.applicationName = applicationName; }

    public String getInstanceId() { return instanceId; }
    public void setInstanceId(String instanceId) { this.instanceId = instanceId; }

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

    public int getPageNum() { return pageNum; }
    public void setPageNum(int pageNum) { this.pageNum = pageNum; }

    public int getPageSize() { return pageSize; }
    public void setPageSize(int pageSize) { this.pageSize = pageSize; }
}
