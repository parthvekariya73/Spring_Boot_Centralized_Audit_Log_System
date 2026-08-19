import axios from 'axios';

// ─── Base configuration ───────────────────────────────────────────────────────
const getBaseUrl = () => {
  return import.meta.env.VITE_COLLECTOR_URL || 'http://localhost:8085';
};

const api = axios.create({
  baseURL: getBaseUrl(),
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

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
  errorRatePct?: number;
  errorRate?: number;
  avgResponseMs: number;
  activeInstances: number;
  totalInstances: number;
  topSlowEndpoints: EndpointStat[];
  statusDistribution?: Record<string, number>;
  extra?: Record<string, unknown>;
}

export interface HourlyStat {
  hour: string;
  total: number;
  errors: number;
  errorRate?: number;
  errorRatePct?: number;
}

export interface EndpointStat {
  url: string;
  method?: string;
  httpMethod?: string;
  requestCount?: number;
  callCount?: number;
  avgDurationMs: number;
  maxDurationMs?: number;
  errorCount?: number;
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
  instanceId?: string;
  traceId?: string;
  httpMethod?: string;
  url?: string;
  statusCode?: number;
  statusCodeMin?: number;
  statusCodeMax?: number;
  statusCodeFrom?: number;
  statusCodeTo?: number;
  minDurationMs?: number;
  maxDurationMs?: number;
  durationMsFrom?: number;
  durationMsTo?: number;
  fromDate?: string;
  toDate?: string;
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
  statusCode?: number;
  createdAt?: string;
  deletedAt?: string;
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
  search: (req: SearchRequest) => {
    const payload = {
      ...req,
      statusCodeMin: req.statusCodeMin ?? req.statusCodeFrom,
      statusCodeMax: req.statusCodeMax ?? req.statusCodeTo,
      minDurationMs: req.minDurationMs ?? req.durationMsFrom,
      maxDurationMs: req.maxDurationMs ?? req.durationMsTo,
      fromDate: req.fromDate ?? req.fromTime,
      toDate: req.toDate ?? req.toTime,
    };
    return api.post<PageResponse<TraceItem>>('/api/v2/audit/search', payload);
  },

  getTrace: (traceId: string) =>
    api.get<TraceItem>(`/api/v2/audit/trace/${traceId}`),

  deleteTraces: (applicationName: string, instanceId: string) =>
    api.delete('/api/v2/audit/cleanup', { params: { applicationName, instanceId } }),
};

export interface InstanceSearchParams {
  search?: string;
  status?: string;
  applicationName?: string;
  environment?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface InstancePageResponse {
  content: ApplicationInstance[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

// ─── Instances API ─────────────────────────────────────────────────────────────
export const instancesApi = {
  list: (params?: InstanceSearchParams | string, applicationName?: string) => {
    if (typeof params === 'string' || typeof applicationName === 'string') {
      return api.get<any>('/api/v2/instances', {
        params: { status: params, applicationName },
      });
    }
    return api.get<any>('/api/v2/instances', { params });
  },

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
