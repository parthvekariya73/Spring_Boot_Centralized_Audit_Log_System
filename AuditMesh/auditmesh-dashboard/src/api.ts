import axios from 'axios';

// ─── Base configuration ───────────────────────────────────────────────────────
const getBaseUrl = () => {
  const stored = localStorage.getItem('auditmesh_collector_url');
  return stored || 'http://localhost:8085';
};

const api = axios.create({
  baseURL: getBaseUrl(),
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

// Intercept to always use latest stored URL
api.interceptors.request.use((config) => {
  config.baseURL = getBaseUrl();
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    console.error('[AuditMesh API]', err.config?.url, err.response?.status, err.message);
    return Promise.reject(err);
  }
);

// ─── Types ────────────────────────────────────────────────────────────────────
export interface AnalyticsSummary {
  totalRequests: number;
  totalErrors: number;
  errorRate: number;
  avgResponseMs: number;
  activeInstances: number;
  totalInstances: number;
  topSlowEndpoints: EndpointStat[];
  extra: Record<string, unknown>;
}

export interface HourlyStat {
  hour: string;
  total: number;
  errors: number;
  errorRate: number;
}

export interface EndpointStat {
  httpMethod: string;
  url: string;
  callCount: number;
  avgDurationMs: number;
  errorCount: number;
}

export interface TraceItem {
  traceId: string;
  applicationName: string;
  applicationVersion: string;
  instanceId: string;
  environment: string;
  httpMethod: string;
  url: string;
  clientIp: string;
  userAgent: string;
  statusCode: number;
  durationMs: number;
  createdAt: string;
  requestBody?: string;
  responseBody?: string;
  rootSpans?: SpanNode[];
}

export interface SpanNode {
  spanId: string;
  parentSpanId?: string;
  eventType: string;
  functionType?: string;
  businessRequestType?: string;
  className?: string;
  packagePath?: string;
  methodName?: string;
  returnType?: string;
  argumentsJson?: string;
  responseJson?: string;
  exceptionClass?: string;
  exceptionMessage?: string;
  exceptionStackTrace?: string;
  durationMs?: number;
  durationNanos?: number;
  createdAt?: string;
  children: SpanNode[];
}

export interface SearchRequest {
  applicationName?: string;
  traceId?: string;
  httpMethod?: string;
  url?: string;
  statusCodeFrom?: number;
  statusCodeTo?: number;
  durationMsFrom?: number;
  durationMsTo?: number;
  fromTime?: string;
  toTime?: string;
  environment?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface ApplicationInstance {
  instanceId: string;
  applicationName: string;
  applicationVersion: string;
  environment: string;
  hostname?: string;
  ipAddress?: string;
  lastHeartbeat: string;
  status: string;
  requestCount: number;
  errorCount: number;
  avgResponseMs: number;
  tags?: Record<string, string>;
}

export interface ImportJob {
  id: string;
  applicationName?: string;
  applicationVersion?: string;
  fileName: string;
  fileSize: number;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  recordsProcessed: number;
  recordsSkipped: number;
  errorMessage?: string;
  fileFormat: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
}

// ─── Analytics API ─────────────────────────────────────────────────────────────
export const analyticsApi = {
  getSummary: (applicationName?: string) =>
    api.get<AnalyticsSummary>('/api/v2/audit/analytics/summary', {
      params: { applicationName },
    }),

  getErrorRate: (hours = 24) =>
    api.get<HourlyStat[]>('/api/v2/audit/analytics/error-rate', {
      params: { hours },
    }),

  getTopEndpoints: (limit = 10, sortBy = 'slowest') =>
    api.get<EndpointStat[]>('/api/v2/audit/analytics/top-endpoints', {
      params: { limit, sortBy },
    }),

  getResponseHistogram: (applicationName?: string) =>
    api.get<Record<string, number>>('/api/v2/audit/analytics/response-time-histogram', {
      params: { applicationName },
    }),
};

// ─── Search API ─────────────────────────────────────────────────────────────────
export const searchApi = {
  search: (req: SearchRequest) =>
    api.post<PageResponse<TraceItem>>('/api/v2/audit/search', req),

  getTrace: (traceId: string) =>
    api.get<TraceItem>(`/api/v2/audit/trace/${traceId}`),

  deleteTraces: (applicationName: string, instanceId: string) =>
    api.delete('/api/v2/audit/cleanup', { params: { applicationName, instanceId } }),
};

// ─── Instances API ─────────────────────────────────────────────────────────────
export const instancesApi = {
  list: (status?: string, applicationName?: string) =>
    api.get<ApplicationInstance[]>('/api/v2/instances', {
      params: { status, applicationName },
    }),

  get: (instanceId: string) =>
    api.get<ApplicationInstance>(`/api/v2/instances/${instanceId}`),

  deregister: (instanceId: string) =>
    api.delete<{ status: string }>(`/api/v2/instances/${instanceId}`),
};

// ─── Import API ─────────────────────────────────────────────────────────────────
export const importApi = {
  upload: (file: File, applicationName?: string, format = 'JSON_BATCH') => {
    const formData = new FormData();
    formData.append('file', file);
    if (applicationName) formData.append('applicationName', applicationName);
    formData.append('format', format);
    return api.post<ImportJob>('/api/v2/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getStatus: (jobId: string) =>
    api.get<ImportJob>(`/api/v2/import/status/${jobId}`),

  list: (page = 0, size = 20) =>
    api.get<PageResponse<ImportJob>>('/api/v2/import', { params: { page, size } }),
};

export default api;
