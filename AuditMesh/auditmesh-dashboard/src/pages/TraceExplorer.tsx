import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { searchApi, type TraceItem, type SearchRequest } from '../api';
import { SlidersHorizontal, ChevronLeft, ChevronRight, Eye, X, Copy, Check, Search, RotateCcw } from 'lucide-react';

// ─── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ code }: { code: number }) {
  const cls = code >= 500 ? 'badge-danger' : code >= 400 ? 'badge-warning' : code >= 300 ? 'badge-info' : 'badge-success';
  return <span className={`badge ${cls}`}>{code}</span>;
}

// ─── Duration badge ────────────────────────────────────────────────────────────
function DurationBadge({ ms }: { ms: number }) {
  const color = ms >= 1000 ? 'var(--danger)' : ms >= 200 ? 'var(--warning)' : 'var(--success)';
  return (
    <span style={{ color, fontWeight: 600, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
      {ms}ms
    </span>
  );
}

// ─── Count active filters ──────────────────────────────────────────────────────
function countActiveFilters(f: SearchRequest): number {
  const skip = new Set(['size', 'sortBy', 'sortDir', 'page']);
  return Object.entries(f).filter(([k, v]) => !skip.has(k) && v !== undefined && v !== '').length;
}

// ─── Trace Explorer ────────────────────────────────────────────────────────────
export default function TraceExplorer({ refreshKey }: { refreshKey: number }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [traces, setTraces] = useState<TraceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [copiedTraceId, setCopiedTraceId] = useState<string | null>(null);

  const handleCopyTraceId = (id?: string) => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopiedTraceId(id);
    setTimeout(() => setCopiedTraceId(null), 2000);
  };

  // ── Active applied filters ─────────────────────────────────────────────────
  const [filters, setFilters] = useState<SearchRequest>(() => {
    const appName = searchParams.get('applicationName');
    const instId  = searchParams.get('instanceId');
    const urlParam = searchParams.get('url') || searchParams.get('search');
    const traceIdParam = searchParams.get('traceId');
    const envParam = searchParams.get('environment');
    const methodParam = searchParams.get('httpMethod') || searchParams.get('method');

    return {
      size: 10,
      sortBy: 'createdAt',
      sortDir: 'DESC',
      applicationName: appName || undefined,
      instanceId: instId || undefined,
      url: urlParam || undefined,
      traceId: traceIdParam || undefined,
      environment: envParam || undefined,
      httpMethod: methodParam || undefined,
    };
  });

  // ── Draft filters for form editing inside drawer ───────────────────────────
  const [draftFilters, setDraftFilters] = useState<SearchRequest>(filters);

  // Sync URL search params whenever query parameters change
  useEffect(() => {
    const appName = searchParams.get('applicationName');
    const instId  = searchParams.get('instanceId');
    const urlParam = searchParams.get('url') || searchParams.get('search');
    const traceIdParam = searchParams.get('traceId');
    const envParam = searchParams.get('environment');
    const methodParam = searchParams.get('httpMethod') || searchParams.get('method');

    const newFilters: SearchRequest = {
      size: 10,
      sortBy: 'createdAt',
      sortDir: 'DESC',
      applicationName: appName || undefined,
      instanceId: instId || undefined,
      url: urlParam || undefined,
      traceId: traceIdParam || undefined,
      environment: envParam || undefined,
      httpMethod: methodParam || undefined,
    };

    setFilters(newFilters);
    setDraftFilters(newFilters);
    setPage(0);
  }, [searchParams]);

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

  const totalPages = Math.ceil(total / (filters.size ?? 10));
  const activeFilterCount = countActiveFilters(filters);

  const getActiveFilterList = () => {
    const list: { key: keyof SearchRequest; label: string; value: string }[] = [];
    if (filters.applicationName) list.push({ key: 'applicationName', label: 'App', value: filters.applicationName });
    if (filters.instanceId) list.push({ key: 'instanceId', label: 'Instance', value: filters.instanceId });
    if (filters.traceId) list.push({ key: 'traceId', label: 'Trace ID', value: filters.traceId });
    if (filters.httpMethod) list.push({ key: 'httpMethod', label: 'Method', value: filters.httpMethod });
    if (filters.url) list.push({ key: 'url', label: 'URL', value: filters.url });
    if (filters.statusCodeFrom) list.push({ key: 'statusCodeFrom', label: 'Status ≥', value: String(filters.statusCodeFrom) });
    if (filters.environment) list.push({ key: 'environment', label: 'Env', value: filters.environment });
    if (filters.durationMsFrom) list.push({ key: 'durationMsFrom', label: 'Min Latency', value: `${filters.durationMsFrom}ms` });
    if (filters.fromTime) list.push({ key: 'fromTime', label: 'From', value: filters.fromTime.slice(0, 16).replace('T', ' ') });
    return list;
  };

  const activeFilterList = getActiveFilterList();

  const setDraftFilter = (key: keyof SearchRequest, val: string | number | undefined) => {
    setDraftFilters(prev => ({ ...prev, [key]: val || undefined }));
  };

  // ── Apply filters button handler ──
  const handleApplyFilters = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFilters({
      ...draftFilters,
      size: filters.size ?? 10,
      sortBy: filters.sortBy ?? 'createdAt',
      sortDir: filters.sortDir ?? 'DESC',
    });
    setPage(0);
  };

  // ── Reset all filters handler ──
  const clearFilters = () => {
    const reset: SearchRequest = { size: filters.size ?? 10, sortBy: 'createdAt', sortDir: 'DESC' };
    setDraftFilters(reset);
    setFilters(reset);
    setPage(0);
  };

  // ── Remove single filter chip ──
  const removeFilter = (key: keyof SearchRequest) => {
    const updated = { ...filters, [key]: undefined };
    setFilters(updated);
    setDraftFilters(prev => ({ ...prev, [key]: undefined }));
    setPage(0);
  };

  return (
    <div className="page-container animate-fade-in">

      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title">Trace Explorer</div>
          <div className="page-subtitle">
            {total.toLocaleString()} trace{total !== 1 ? 's' : ''} found
            {activeFilterCount > 0 && (
              <span style={{ marginLeft: 8, color: 'var(--primary-light)', fontWeight: 500 }}>
                · {activeFilterCount} filter{activeFilterCount !== 1 ? 's' : ''} active
              </span>
            )}
          </div>
        </div>

        <div className="flex gap-2" style={{ alignItems: 'center' }}>
          {/* Filters toggle button */}
          <button
            id="btn-toggle-filters"
            className={`btn ${showFilters ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setShowFilters(v => !v)}
            style={{ gap: 8 }}
          >
            <span className={`filter-icon-wrap ${showFilters ? 'rotated' : ''}`}>
              <SlidersHorizontal size={14} />
            </span>
            Filters
            {activeFilterCount > 0 && (
              <span className="filter-count-badge">{activeFilterCount}</span>
            )}
          </button>
        </div>
      </div>

      {/* ── Animated Filter Panel ── */}
      <div className={`filter-panel-wrapper ${showFilters ? 'open' : 'closed'}`}>
        <div className="glass-card" style={{ padding: 20, marginBottom: 18 }}>
          <form onSubmit={handleApplyFilters}>
            {/* Filter panel header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: activeFilterList.length > 0 ? 12 : 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <SlidersHorizontal size={14} color="var(--primary-light)" />
                <span>Search Filters</span>
                {activeFilterCount > 0 ? (
                  <span className="filter-active-pill">
                    {activeFilterCount} Active
                  </span>
                ) : (
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 400 }}>
                    (Partial LIKE / Substring search enabled)
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  id="btn-clear-filters"
                  className="btn btn-ghost btn-sm"
                  onClick={clearFilters}
                  style={{ color: activeFilterCount > 0 ? 'var(--danger)' : 'var(--text-muted)', fontSize: 12, gap: 4 }}
                >
                  <RotateCcw size={12} />
                  Reset All
                </button>
                <button
                  type="submit"
                  id="btn-apply-filters"
                  className="btn btn-primary btn-sm"
                  style={{ gap: 6, fontWeight: 600, padding: '6px 14px' }}
                >
                  <Search size={13} />
                  Apply Filters
                </button>
              </div>
            </div>

            {/* Active Filter Chips Bar */}
            {activeFilterList.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 14, paddingBottom: 10, borderBottom: '1px dashed var(--border)' }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', marginRight: 2 }}>Active:</span>
                {activeFilterList.map(item => (
                  <span key={item.key} className="filter-chip">
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.label}:</span>
                    <span className="mono" style={{ color: 'var(--primary-light)' }}>{item.value}</span>
                    <span
                      className="filter-chip-remove"
                      onClick={() => removeFilter(item.key)}
                      title={`Remove ${item.label} filter`}
                    >
                      <X size={12} />
                    </span>
                  </span>
                ))}
              </div>
            )}

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: 14,
              marginBottom: 16,
            }}>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 5, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Application
                </label>
                <input id="filter-app-name" className="form-input" placeholder="e.g. audit or order"
                  value={draftFilters.applicationName ?? ''}
                  onChange={e => setDraftFilter('applicationName', e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 5, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Instance ID
                </label>
                <input id="filter-instance-id" className="form-input" placeholder="e.g. instance-01"
                  value={draftFilters.instanceId ?? ''}
                  onChange={e => setDraftFilter('instanceId', e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 5, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Trace ID
                </label>
                <input id="filter-trace-id" className="form-input" placeholder="e.g. 7abb or full id"
                  value={draftFilters.traceId ?? ''}
                  onChange={e => setDraftFilter('traceId', e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 5, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  HTTP Method
                </label>
                <select id="filter-method" className="form-input"
                  value={draftFilters.httpMethod ?? ''}
                  onChange={e => setDraftFilter('httpMethod', e.target.value)}>
                  <option value="">All Methods</option>
                  {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(m =>
                    <option key={m} value={m}>{m}</option>
                  )}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 5, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  URL Contains
                </label>
                <input id="filter-url" className="form-input" placeholder="e.g. /api/orders"
                  value={draftFilters.url ?? ''}
                  onChange={e => setDraftFilter('url', e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 5, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Min Status Code
                </label>
                <input id="filter-status-from" className="form-input" type="number" placeholder="e.g. 400 for errors"
                  value={draftFilters.statusCodeFrom ?? ''}
                  onChange={e => setDraftFilter('statusCodeFrom', e.target.value ? +e.target.value : undefined)} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 5, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Environment
                </label>
                <select id="filter-env" className="form-input"
                  value={draftFilters.environment ?? ''}
                  onChange={e => setDraftFilter('environment', e.target.value)}>
                  <option value="">All Environments</option>
                  {['dev', 'staging', 'prod'].map(e => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 5, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Min Duration (ms)
                </label>
                <input id="filter-duration-min" className="form-input" type="number" placeholder="e.g. 500 for slow calls"
                  value={draftFilters.durationMsFrom ?? ''}
                  onChange={e => setDraftFilter('durationMsFrom', e.target.value ? +e.target.value : undefined)} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 5, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  From Date
                </label>
                <input id="filter-from-date" className="form-input" type="datetime-local"
                  value={draftFilters.fromTime?.slice(0, 16) ?? ''}
                  onChange={e => setDraftFilter('fromTime', e.target.value ? new Date(e.target.value).toISOString() : undefined)} />
              </div>
            </div>

            {/* Bottom Actions Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearFilters}
                style={{ color: 'var(--text-secondary)' }}
              >
                Clear
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ gap: 8, padding: '7px 20px', fontWeight: 600 }}
              >
                <Search size={14} />
                Apply Filters
              </button>
            </div>
          </form>
        </div>
      </div>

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
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(10)].map((_, i) => (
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
                  <td colSpan={8} style={{ textAlign: 'center', padding: 52, color: 'var(--text-muted)', fontSize: 14 }}>
                    <div style={{ marginBottom: 8 }}>🔍 No traces found</div>
                    <div style={{ fontSize: 12 }}>Try adjusting your search criteria</div>
                  </td>
                </tr>
              ) : traces.map(trace => {
                const env = (trace.environment || 'dev').toLowerCase();
                return (
                  <tr
                    key={trace.traceId}
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/traces/${trace.traceId}`)}
                  >
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          className="mono"
                          style={{ fontSize: 11, letterSpacing: '0.02em', cursor: 'help' }}
                          title={trace.traceId}
                        >
                          {trace.traceId?.slice(0, 16)}…
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyTraceId(trace.traceId);
                          }}
                          className="btn btn-ghost btn-icon btn-sm"
                          title="Copy full Trace ID"
                          style={{
                            padding: '2px 4px',
                            height: 'auto',
                            color: copiedTraceId === trace.traceId ? 'var(--success)' : 'var(--text-muted)',
                            border: 'none',
                            background: 'transparent',
                            flexShrink: 0,
                          }}
                        >
                          {copiedTraceId === trace.traceId ? <Check size={11} /> : <Copy size={11} />}
                        </button>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{ fontSize: 13, fontWeight: 500, cursor: 'help' }}
                          title={`${trace.applicationName} (${trace.applicationVersion || 'v1.0'})`}
                        >
                          {trace.applicationName}
                        </span>
                        {trace.environment && (
                          <span className={`badge badge-env-${env}`}>
                            {trace.environment}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`badge method-${trace.httpMethod?.toLowerCase()}`}>{trace.httpMethod}</span>
                    </td>
                    <td
                      className="mono truncate"
                      style={{ maxWidth: 240, cursor: 'help' }}
                      title={trace.url}
                    >
                      {trace.url}
                    </td>
                    <td><StatusBadge code={trace.statusCode} /></td>
                    <td><DurationBadge ms={trace.durationMs} /></td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }} title={trace.createdAt ? new Date(trace.createdAt).toISOString() : ''}>
                      {trace.createdAt ? new Date(trace.createdAt).toLocaleString() : '—'}
                    </td>
                    <td>
                      <button
                        id={`btn-view-trace-${trace.traceId?.slice(0, 8)}`}
                        className="btn btn-ghost btn-icon btn-sm"
                        title="Open full API trace page"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/traces/${trace.traceId}`);
                        }}
                      >
                        <Eye size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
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
            gap: 12,
            flexWrap: 'wrap',
          }}>
            {/* Left: showing info + rows-per-page */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                Showing <strong style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                  {page * (filters.size ?? 10) + 1}–{Math.min((page + 1) * (filters.size ?? 10), total)}
                </strong> of <strong style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{total.toLocaleString()}</strong>
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Rows:</span>
                <select
                  className="form-input"
                  style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                  value={filters.size ?? 10}
                  onChange={e => {
                    setFilters(prev => ({ ...prev, size: +e.target.value }));
                    setPage(0);
                  }}
                >
                  {[10, 25, 50].map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Right: page controls */}
            <div className="flex gap-2" style={{ alignItems: 'center' }}>
              <button
                id="btn-prev-page"
                className="btn btn-ghost btn-sm"
                disabled={page === 0}
                onClick={() => setPage(p => p - 1)}
              >
                <ChevronLeft size={13} />
                Prev
              </button>
              <span style={{ padding: '4px 12px', color: 'var(--text-primary)', fontSize: 13, fontWeight: 500, background: 'var(--bg-card)', borderRadius: 6, border: '1px solid var(--border)' }}>
                {page + 1} / {totalPages}
              </span>
              <button
                id="btn-next-page"
                className="btn btn-ghost btn-sm"
                disabled={page >= totalPages - 1}
                onClick={() => setPage(p => p + 1)}
              >
                Next
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
