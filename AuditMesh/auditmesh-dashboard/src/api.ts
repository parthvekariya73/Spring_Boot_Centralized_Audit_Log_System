import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';

// ─── Base configuration ───────────────────────────────────────────────────────
const getBaseUrl = () => {
  return import.meta.env.VITE_COLLECTOR_URL || 'http://localhost:8085';
};

const api = axios.create({
  baseURL: getBaseUrl(),
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Token Management Helpers ─────────────────────────────────────────────────
const ACCESS_TOKEN_KEY = 'auditmesh_access_token';
const REFRESH_TOKEN_KEY = 'auditmesh_refresh_token';
const USER_INFO_KEY = 'auditmesh_user_info';

export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  setAccessToken: (token: string) => localStorage.setItem(ACCESS_TOKEN_KEY, token),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setRefreshToken: (token: string) => localStorage.setItem(REFRESH_TOKEN_KEY, token),
  getUser: (): AuthUser | null => {
    try {
      const data = localStorage.getItem(USER_INFO_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },
  setUser: (user: AuthUser) => localStorage.setItem(USER_INFO_KEY, JSON.stringify(user)),
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_INFO_KEY);
  },
};

// ─── Request Interceptor: Attach JWT Bearer Token ─────────────────────────────
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  config.baseURL = getBaseUrl();
  const token = tokenStorage.getAccessToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Response Interceptor: Auto-Refresh on 401 ────────────────────────────────
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: AxiosError | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (res) => res,
  async (err: AxiosError) => {
    const originalRequest = err.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Don't intercept auth endpoints to avoid infinite loops
    if (
      err.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/api/v2/auth/login') &&
      !originalRequest.url?.includes('/api/v2/auth/refresh')
    ) {
      const refreshToken = tokenStorage.getRefreshToken();
      if (!refreshToken) {
        tokenStorage.clear();
        window.dispatchEvent(new Event('auditmesh_auth_expired'));
        return Promise.reject(err);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return api(originalRequest);
          })
          .catch((e) => Promise.reject(e));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const response = await axios.post<TokenResponse>(
          `${getBaseUrl()}/api/v2/auth/refresh`,
          { refreshToken }
        );

        const { accessToken, refreshToken: newRefreshToken } = response.data;
        tokenStorage.setAccessToken(accessToken);
        if (newRefreshToken) {
          tokenStorage.setRefreshToken(newRefreshToken);
        }

        processQueue(null, accessToken);
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }
        return api(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr as AxiosError, null);
        tokenStorage.clear();
        window.dispatchEvent(new Event('auditmesh_auth_expired'));
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(err);
  }
);

// ─── Auth Types ───────────────────────────────────────────────────────────────
export type UserRole = 'ADMIN' | 'OPERATOR' | 'VIEWER';

export interface AuthUser {
  userId?: number;
  username: string;
  role: UserRole;
  email?: string;
  fullName?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  username: string;
  role: UserRole;
  userId?: number;
}

// ─── Domain Types ─────────────────────────────────────────────────────────────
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
  // User & Session tracking (v2.1)
  userId?: string;
  sessionId?: string;
  correlationId?: string;
  actionType?: string;
  resourceType?: string;
  isError?: boolean;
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
  // Span enrichment (v2.1)
  dbQueryCount?: number;
  cacheHit?: boolean;
  errorType?: string;
  createdAt?: string;
  children: SpanNode[];
}

export interface SearchRequest {
  applicationName?: string;
  instanceId?: string;
  traceId?: string;
  httpMethod?: string;
  url?: string;
  userId?: string;
  actionType?: string;
  correlationId?: string;
  resourceType?: string;
  isError?: boolean;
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
  statusCode?: number; // 1=ACTIVE, 0=OFFLINE, 9=DELETED
  createdAt?: string;
  deletedAt?: string;
  requestCount: number;
  errorCount: number;
  avgResponseMs: number;
  tags?: Record<string, string>;
  metadata?: Record<string, unknown>;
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

// ─── Auth API ─────────────────────────────────────────────────────────────────
export const authApi = {
  login: (req: LoginRequest) =>
    api.post<TokenResponse>('/api/v2/auth/login', req),

  refresh: (refreshToken: string) =>
    api.post<TokenResponse>('/api/v2/auth/refresh', { refreshToken }),

  logout: (refreshToken: string) =>
    api.post<{ message: string }>('/api/v2/auth/logout', { refreshToken }),

  getMe: () =>
    api.get<{ username: string; roles: string[] }>('/api/v2/auth/me'),
};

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
