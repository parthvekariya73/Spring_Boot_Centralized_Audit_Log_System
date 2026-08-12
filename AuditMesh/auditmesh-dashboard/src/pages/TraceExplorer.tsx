import { useState, useEffect, useCallback } from 'react';
import { searchApi, type TraceItem, type SearchRequest } from '../api';
import { Search, Filter, ChevronLeft, ChevronRight, Eye, X } from 'lucide-react';
import TraceWaterfallModal from './TraceWaterfallModal';

// ─── Status code badge ─────────────────────────────────────────────────────────
function StatusBadge({ code }: { code: number }) {
  const cls = code >= 500 ? 'badge-danger' : code >= 400 ? 'badge-warning' : code >= 300 ? 'badge-info' : 'badge-success';
  return <span className={`badge ${cls}`}>{code}</span>;
}

// ─── Duration badge ────────────────────────────────────────────────────────────
function DurationBadge({ ms }: { ms: number }) {
  const color = ms >= 1000 ? 'var(--danger)' : ms >= 200 ? 'var(--warning)' : 'var(--success)';
  return <span style={{ color, fontWeight: 600, fontSize: 13 }}>{ms}ms</span>;
}

// ─── Trace Explorer ────────────────────────────────────────────────────────────
export default function TraceExplorer({ refreshKey }: { refreshKey: number }) {
  const [traces, setTraces] = useState<TraceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);

  // Filter state
  const [filters, setFilters] = useState<SearchRequest>({
    size: 20,
    sortBy: 'createdAt',
    sortDir: 'DESC',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await searchApi.search({ ...filters, page });
      setTraces(res.data.content);
      setTotal(res.data.totalElements);
    } catch {
      setTraces([]);
    } finally {
      setLoading(false);
    }
  }, [filters, page, refreshKey]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / (filters.size ?? 20));

  const setFilter = (key: keyof SearchRequest, val: string | number | undefined) => {
    setFilters(prev => ({ ...prev, [key]: val || undefined }));
    setPage(0);
  };

  return (
    <div className="page-container animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title">Trace Explorer</div>
          <div className="page-subtitle">{total.toLocaleString()} traces found</div>
        </div>
        <div className="flex gap-2">
          <button id="btn-toggle-filters" className="btn btn-ghost" onClick={() => setShowFilters(v => !v)}>
            <Filter size={14} /> Filters {showFilters ? '▲' : '▼'}
          </button>
          <button id="btn-refresh-traces" className="btn btn-primary" onClick={load}>
            <Search size={14} /> Search
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="glass-card" style={{ padding: 20, marginBottom: 20 }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: 12,
          }}>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                Application
              </label>
              <input id="filter-app-name" className="form-input" placeholder="order-service"
                value={filters.applicationName ?? ''}
                onChange={e => setFilter('applicationName', e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                Trace ID
              </label>
              <input id="filter-trace-id" className="form-input" placeholder="abc-123..."
                value={filters.traceId ?? ''}
                onChange={e => setFilter('traceId', e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                HTTP Method
              </label>
              <select id="filter-method" className="form-input"
                value={filters.httpMethod ?? ''}
                onChange={e => setFilter('httpMethod', e.target.value)}>
                <option value="">All</option>
                {['GET','POST','PUT','PATCH','DELETE'].map(m =>
                  <option key={m} value={m}>{m}</option>
                )}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                URL contains
              </label>
              <input id="filter-url" className="form-input" placeholder="/api/orders"
                value={filters.url ?? ''}
                onChange={e => setFilter('url', e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                Status ≥
              </label>
              <input id="filter-status-from" className="form-input" type="number" placeholder="400"
                value={filters.statusCodeFrom ?? ''}
                onChange={e => setFilter('statusCodeFrom', e.target.value ? +e.target.value : undefined)} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                Environment
              </label>
              <select id="filter-env" className="form-input"
                value={filters.environment ?? ''}
                onChange={e => setFilter('environment', e.target.value)}>
                <option value="">All</option>
                {['dev','staging','prod'].map(e => <option key={e} value={e}>{e}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                Min Duration (ms)
              </label>
              <input id="filter-duration-min" className="form-input" type="number" placeholder="500"
                value={filters.durationMsFrom ?? ''}
                onChange={e => setFilter('durationMsFrom', e.target.value ? +e.target.value : undefined)} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                From Date
              </label>
              <input id="filter-from-date" className="form-input" type="datetime-local"
                value={filters.fromTime?.slice(0, 16) ?? ''}
                onChange={e => setFilter('fromTime', e.target.value ? new Date(e.target.value).toISOString() : undefined)} />
            </div>
          </div>
          <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
            <button id="btn-apply-filters" className="btn btn-primary btn-sm" onClick={() => { setPage(0); load(); }}>
              Apply Filters
            </button>
            <button id="btn-clear-filters" className="btn btn-ghost btn-sm" onClick={() => {
              setFilters({ size: 20, sortBy: 'createdAt', sortDir: 'DESC' });
              setPage(0);
            }}>
              <X size={12} /> Clear
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Trace ID</th>
                <th>Application</th>
                <th>Method</th>
                <th>URL</th>
                <th>Status</th>
                <th>Duration</th>
                <th>Time</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(8)].map((_, j) => (
                      <td key={j}>
                        <div className="skeleton" style={{ height: 14, borderRadius: 4 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : traces.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                    No traces found. Try adjusting your filters.
                  </td>
                </tr>
              ) : traces.map(trace => (
                <tr key={trace.traceId}>
                  <td>
                    <span className="mono" style={{ fontSize: 11 }}>
                      {trace.traceId?.slice(0, 16)}…
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: 12, fontWeight: 500 }}>{trace.applicationName}</span>
                    {trace.environment && (
                      <span className="badge badge-muted" style={{ marginLeft: 6, fontSize: 10 }}>
                        {trace.environment}
                      </span>
                    )}
                  </td>
                  <td>
                    <span className={`badge method-${trace.httpMethod?.toLowerCase()}`}>
                      {trace.httpMethod}
                    </span>
                  </td>
                  <td className="mono truncate" style={{ maxWidth: 240 }}>{trace.url}</td>
                  <td><StatusBadge code={trace.statusCode} /></td>
                  <td><DurationBadge ms={trace.durationMs} /></td>
                  <td style={{ fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {trace.createdAt ? new Date(trace.createdAt).toLocaleString() : '—'}
                  </td>
                  <td>
                    <button
                      id={`btn-view-trace-${trace.traceId?.slice(0, 8)}`}
                      className="btn btn-ghost btn-icon btn-sm"
                      title="View waterfall"
                      onClick={() => setSelectedTraceId(trace.traceId)}
                    >
                      <Eye size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && total > 0 && (
          <div style={{
            padding: '12px 20px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 13,
          }}>
            <span style={{ color: 'var(--text-muted)' }}>
              Showing {page * (filters.size ?? 20) + 1}–{Math.min((page + 1) * (filters.size ?? 20), total)} of {total.toLocaleString()}
            </span>
            <div className="flex gap-2">
              <button id="btn-prev-page" className="btn btn-ghost btn-sm" disabled={page === 0}
                onClick={() => setPage(p => p - 1)}>
                <ChevronLeft size={13} />
              </button>
              <span style={{ padding: '4px 10px', color: 'var(--text-primary)' }}>
                {page + 1} / {totalPages}
              </span>
              <button id="btn-next-page" className="btn btn-ghost btn-sm" disabled={page >= totalPages - 1}
                onClick={() => setPage(p => p + 1)}>
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Waterfall modal */}
      {selectedTraceId && (
        <TraceWaterfallModal
          traceId={selectedTraceId}
          onClose={() => setSelectedTraceId(null)}
        />
      )}
    </div>
  );
}
