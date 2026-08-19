import { useEffect, useState, useCallback } from 'react';
import { analyticsApi, type AnalyticsSummary, type HourlyStat, type EndpointStat } from '../api';
import {
  Activity, AlertTriangle, Server, Clock,
  TrendingUp, TrendingDown, BarChart3, Copy, Check,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

// Helper to reliably extract error rate percentage from response
function getErrorRatePct(summary: AnalyticsSummary | null): number {
  if (!summary) return 0;
  if (typeof summary.errorRatePct === 'number') return summary.errorRatePct;
  if (typeof summary.errorRate === 'number') return summary.errorRate;
  if (summary.totalRequests > 0) return (summary.totalErrors * 100.0) / summary.totalRequests;
  return 0;
}

// ─── Format X-Axis Timestamp for Request Volume Chart ──────────────────────────
function formatHourAxis(rawHour: string, volumeHours: number): string {
  if (!rawHour) return '';
  try {
    const date = new Date(rawHour);
    if (isNaN(date.getTime())) return rawHour;

    if (volumeHours <= 24) {
      // 24h view: format as "1:30 PM" or "13:30"
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    }
    // 7d or 30d view: format as "Aug 12"
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return rawHour;
  }
}

// ─── Format Tooltip Timestamp ──────────────────────────────────────────────────
function formatTooltipDate(rawHour: string): string {
  if (!rawHour) return '';
  try {
    const date = new Date(rawHour);
    if (isNaN(date.getTime())) return rawHour;
    return date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return rawHour;
  }
}

// ─── Chart Tooltip ─────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const formattedLabel = formatTooltipDate(label);
  return (
    <div style={{
      background: 'var(--bg-elevated)',
      border: '1.5px solid var(--border)',
      borderRadius: 'var(--radius-sm)',
      padding: '10px 14px',
      fontSize: 12,
      boxShadow: 'var(--shadow-md)',
      maxWidth: 320,
    }}>
      <div style={{ color: 'var(--text-primary)', marginBottom: 6, fontWeight: 600 }}>{formattedLabel}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ color: p.color, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, flexShrink: 0 }} />
          {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
        </div>
      ))}
    </div>
  );
}

// ─── KPI Card (horizontal executive layout) ──────────────────────────────────
function KpiCard({
  label, value, sub, icon: Icon, color, trend,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; color: string; trend?: 'up' | 'down' | null;
}) {
  return (
    <div className="kpi-card animate-fade-in" style={{ '--kpi-accent': color } as React.CSSProperties}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <div className="kpi-label">{label}</div>
          {trend && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 2,
              fontSize: 10, fontWeight: 600,
              color: trend === 'up' ? 'var(--success)' : 'var(--danger)',
              background: trend === 'up' ? 'var(--success-bg)' : 'var(--danger-bg)',
              padding: '1px 6px', borderRadius: 12,
            }}>
              {trend === 'up' ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
              {trend === 'up' ? 'Good' : 'High'}
            </div>
          )}
        </div>
        <div className="kpi-value" style={{ color }}>{value}</div>
        {sub && <div className="kpi-sub">{sub}</div>}
      </div>

      <div className="kpi-icon-wrapper" style={{
        background: `${color}16`,
        boxShadow: `0 0 16px ${color}20`,
      }}>
        <Icon size={21} color={color} strokeWidth={1.85} />
      </div>
    </div>
  );
}

// ─── Performance Bar Cell ──────────────────────────────────────────────────────
function PerfBar({ ms, maxMs }: { ms: number; maxMs: number }) {
  const pct = maxMs > 0 ? Math.round((ms / maxMs) * 100) : 0;
  const color = ms > 1000 ? 'var(--danger)' : ms > 200 ? 'var(--warning)' : 'var(--success)';
  return (
    <div className="perf-bar-wrap">
      <span style={{ color, fontWeight: 600, fontSize: 13, minWidth: 52, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
        {ms.toFixed(0)}ms
      </span>
      <div className="perf-bar-track">
        <div className="perf-bar-fill" style={{ width: `${pct}%`, background: color, opacity: 0.8 }} />
      </div>
    </div>
  );
}

// ─── Dashboard Overview ────────────────────────────────────────────────────────
export default function DashboardOverview({ refreshKey }: { refreshKey: number }) {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [hourly, setHourly] = useState<HourlyStat[]>([]);
  const [topEndpoints, setTopEndpoints] = useState<EndpointStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [volumeHours, setVolumeHours] = useState<number>(24); // 24h, 168h (7d), 720h (30d)
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const handleCopyUrl = (url?: string) => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  // ── 1. Load summary & top endpoints on initial mount or global refresh ──
  const loadOverview = useCallback(async () => {
    try {
      const [s, e] = await Promise.all([
        analyticsApi.getSummary(),
        analyticsApi.getTopEndpoints(10, 'slowest'), // default limit 10
      ]);
      setSummary(s.data);
      const endpoints = (e.data && e.data.length > 0) ? e.data : (s.data?.topSlowEndpoints ?? []);
      setTopEndpoints(endpoints);
    } catch {
      setError('Could not connect to collector. Check Settings → Collector URL.');
    }
  }, []);

  // ── 2. Load request volume data for the selected hours ──
  const [volumeLoading, setVolumeLoading] = useState(false);
  const loadVolumeData = useCallback(async (h: number) => {
    setVolumeLoading(true);
    try {
      const res = await analyticsApi.getErrorRate(h);
      setHourly(res.data);
    } catch {
      setHourly([]);
    } finally {
      setVolumeLoading(false);
    }
  }, []);

  // ── 3. Initial load & global refreshKey effect ──
  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([loadOverview(), loadVolumeData(volumeHours)]).finally(() => {
      setLoading(false);
    });
  }, [loadOverview, loadVolumeData, refreshKey]);

  // ── 4. Volume filter change ONLY triggers the volume API call ──
  const handleVolumeFilterChange = (h: number) => {
    if (h === volumeHours) return;
    setVolumeHours(h);
    loadVolumeData(h); // ONLY this single API call runs!
  };

  // ─── Loading skeleton ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="page-container animate-fade-in">
        <div className="page-header">
          <div>
            <div className="page-title">Dashboard Overview</div>
            <div className="page-subtitle">Real-time audit observability platform</div>
          </div>
        </div>
        <div className="grid-4" style={{ marginBottom: 20 }}>
          {[...Array(4)].map((_, i) => (
            <div key={i} className="kpi-card">
              <div style={{ flex: 1 }}>
                <div className="skeleton" style={{ width: '55%', height: 10, marginBottom: 8 }} />
                <div className="skeleton" style={{ width: '70%', height: 26, marginBottom: 6 }} />
                <div className="skeleton" style={{ width: '45%', height: 10 }} />
              </div>
              <div className="skeleton" style={{ width: 42, height: 42, borderRadius: 11, flexShrink: 0 }} />
            </div>
          ))}
        </div>
        <div className="grid-2">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="glass-card" style={{ padding: 24 }}>
              <div className="skeleton" style={{ height: 220, borderRadius: 8 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ─── Error state ───────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="page-container">
        <div className="page-header">
          <div>
            <div className="page-title">Dashboard Overview</div>
            <div className="page-subtitle">Real-time audit observability platform</div>
          </div>
        </div>
        <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
          <div style={{
            width: 64, height: 64,
            borderRadius: 16,
            background: 'var(--warning-bg)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
          }}>
            <AlertTriangle size={30} color="var(--warning)" />
          </div>
          <div style={{ fontFamily: "'Outfit','Inter',sans-serif", fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
            Collector Unreachable
          </div>
          <button
            className="btn btn-primary"
            onClick={() => {
              setLoading(true);
              setError(null);
              Promise.all([loadOverview(), loadVolumeData(volumeHours)]).finally(() => setLoading(false));
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const chartData = hourly.map(h => ({
    rawHour: h.hour,
    displayHour: formatHourAxis(h.hour, volumeHours),
    Requests: h.total,
    Errors: h.errors,
  }));

  const maxMs = Math.max(...topEndpoints.map(e => e.avgDurationMs ?? 0), 1);
  const errorRateVal = getErrorRatePct(summary);
  const hasVolumeData = chartData.length > 0 && chartData.some(d => (d.Requests > 0 || d.Errors > 0));

  return (
    <div className="page-container animate-fade-in">

      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard Overview</div>
          <div className="page-subtitle">Real-time audit observability · {topEndpoints.length} endpoints tracked</div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <KpiCard
          label="Total Requests"
          value={summary?.totalRequests?.toLocaleString() ?? '—'}
          sub="All time ingested"
          icon={Activity}
          color="var(--primary)"
        />
        <KpiCard
          label="Error Rate"
          value={`${errorRateVal.toFixed(1)}%`}
          sub={`${summary?.totalErrors?.toLocaleString() ?? 0} total errors`}
          icon={AlertTriangle}
          color={errorRateVal > 5 ? 'var(--danger)' : 'var(--success)'}
          trend={errorRateVal > 5 ? 'down' : 'up'}
        />
        <KpiCard
          label="Avg Response"
          value={`${summary?.avgResponseMs?.toFixed(0) ?? '0'}ms`}
          sub="Mean end-to-end latency"
          icon={Clock}
          color="var(--accent)"
        />
        <KpiCard
          label="Active Instances"
          value={summary?.activeInstances ?? 0}
          sub={`${summary?.totalInstances ?? 0} total registered`}
          icon={Server}
          color="var(--success)"
        />
      </div>

      {/* Charts Row */}
      <div className="grid-2" style={{ marginBottom: 24 }}>

        {/* Request / Error timeline with formatted time labels & filter toggles */}
        <div className="glass-card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
            <div>
              <div className="section-title">Request Volume</div>
              <div className="section-sub">
                {volumeHours === 24 ? 'Hourly breakdown (24 hours)' : volumeHours === 168 ? 'Daily breakdown (7 days)' : 'Monthly breakdown (30 days)'}
              </div>
            </div>

            {/* Time range filter buttons */}
            <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', padding: 3, borderRadius: 8, border: '1px solid var(--border)' }}>
              {[
                { label: '24h', hours: 24 },
                { label: '7d', hours: 168 },
                { label: '30d', hours: 720 },
              ].map(f => (
                <button
                  key={f.hours}
                  id={`btn-vol-filter-${f.label}`}
                  onClick={() => handleVolumeFilterChange(f.hours)}
                  style={{
                    padding: '4px 10px',
                    fontSize: 11.5,
                    fontWeight: volumeHours === f.hours ? 600 : 500,
                    borderRadius: 6,
                    border: 'none',
                    cursor: 'pointer',
                    background: volumeHours === f.hours ? 'var(--primary)' : 'transparent',
                    color: volumeHours === f.hours ? '#ffffff' : 'var(--text-secondary)',
                    transition: 'all var(--transition)',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ opacity: volumeLoading ? 0.45 : 1, transition: 'opacity 0.25s ease' }}>
            {hasVolumeData ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="gRequests" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gErrors" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--danger)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--danger)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="rawHour"
                    tickFormatter={(val) => formatHourAxis(val, volumeHours)}
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                  <Area type="monotone" dataKey="Requests" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#gRequests)" dot={false} />
                  <Area type="monotone" dataKey="Errors" stroke="var(--danger)" strokeWidth={2} fill="url(#gErrors)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{
                height: 260,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'var(--bg-card)',
                borderRadius: 'var(--radius-sm)',
                border: '1px dashed var(--border)',
                textAlign: 'center',
                padding: '24px 20px',
              }}>
                <div style={{
                  width: 44, height: 44,
                  borderRadius: 12,
                  background: 'rgba(124, 58, 237, 0.12)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 12,
                  color: 'var(--primary-light)',
                }}>
                  <BarChart3 size={22} />
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                  No Request Traffic in Past {volumeHours === 24 ? '24 Hours' : volumeHours === 168 ? '7 Days' : '30 Days'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 360, lineHeight: 1.5 }}>
                  No HTTP requests or errors were captured during this timeframe. Try switching to 7d or 30d, or trigger calls to your microservice.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ─── Slowest Endpoints — Redesigned High-End Ranked Performance List ─── */}
        <div className="glass-card" style={{ padding: 24, display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div className="section-title">Slowest Endpoints</div>
              <div className="section-sub">Ranked by mean response time</div>
            </div>
            <span className="badge badge-muted">{topEndpoints.length} tracked</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, justifyContent: 'center' }}>
            {topEndpoints.slice(0, 5).map((ep, i) => {
              const method = ep.method || ep.httpMethod || 'GET';
              const calls = ep.requestCount ?? ep.callCount ?? 0;
              const ms = ep.avgDurationMs ?? 0;
              const pct = Math.min(100, Math.round((ms / maxMs) * 100));
              const barColor = ms > 1000 ? 'var(--danger)' : ms > 200 ? 'var(--warning)' : 'var(--primary-light)';

              return (
                <div
                  key={i}
                  title={ep.url} // Hover tooltip with full URL
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '10px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    transition: 'all var(--transition)',
                    cursor: 'help',
                    minWidth: 0,
                    overflow: 'hidden',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border-hover)')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
                >
                  {/* Row Top: Method badge + Endpoint Path + Latency */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1, overflow: 'hidden' }}>
                      <span className={`badge method-${method.toLowerCase()}`} style={{ flexShrink: 0 }}>
                        {method}
                      </span>
                      <span
                        className="mono"
                        style={{
                          fontSize: 12,
                          color: 'var(--text-primary)',
                          fontWeight: 500,
                          flex: 1,
                          minWidth: 0,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          display: 'block',
                        }}
                      >
                        {ep.url}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyUrl(ep.url);
                        }}
                        className="btn btn-ghost btn-icon btn-sm"
                        title="Copy endpoint path"
                        style={{
                          padding: '2px 4px',
                          height: 'auto',
                          color: copiedUrl === ep.url ? 'var(--success)' : 'var(--text-muted)',
                          border: 'none',
                          background: 'transparent',
                          flexShrink: 0,
                        }}
                      >
                        {copiedUrl === ep.url ? <Check size={11} /> : <Copy size={11} />}
                      </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{calls} calls</span>
                      <span style={{ fontSize: 12.5, fontWeight: 600, color: barColor, fontVariantNumeric: 'tabular-nums' }}>
                        {ms.toFixed(0)}ms
                      </span>
                    </div>
                  </div>

                  {/* Latency Progress Bar */}
                  <div style={{ width: '100%', height: 4, borderRadius: 2, background: 'var(--border)', overflow: 'hidden' }}>
                    <div style={{
                      width: `${pct}%`,
                      height: '100%',
                      borderRadius: 2,
                      background: barColor,
                      transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                    }} />
                  </div>
                </div>
              );
            })}

            {topEndpoints.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 30, fontSize: 13 }}>
                No endpoint statistics recorded yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Endpoints detail table (limit 10 with full URL hover & mini copy button) */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div className="section-title">Top Slow Endpoints — Detail</div>
            <div className="section-sub">Ranked by mean response time · hover endpoint for full URL</div>
          </div>
          <span className="badge badge-muted">{topEndpoints.length} endpoints</span>
        </div>
        <div style={{ overflowX: 'auto', padding: '0 8px 8px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 36, textAlign: 'center' }}>#</th>
                <th style={{ width: 80 }}>Method</th>
                <th>Endpoint</th>
                <th style={{ textAlign: 'right', width: 90 }}>Calls</th>
                <th style={{ width: 180 }}>Avg Duration</th>
                <th style={{ textAlign: 'center', width: 80 }}>Errors</th>
              </tr>
            </thead>
            <tbody>
              {topEndpoints.map((ep, i) => {
                const method = ep.method || ep.httpMethod || 'GET';
                const calls = ep.requestCount ?? ep.callCount ?? 0;
                const errors = ep.errorCount ?? 0;

                return (
                  <tr key={i}>
                    {/* Index number column */}
                    <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        width: 22, height: 22, borderRadius: '50%',
                        background: i === 0 ? 'var(--danger-bg)' : i === 1 ? 'var(--warning-bg)' : i === 2 ? 'var(--primary-glow)' : 'var(--bg-card)',
                        color: i === 0 ? 'var(--danger)' : i === 1 ? 'var(--warning)' : i === 2 ? 'var(--primary-light)' : 'var(--text-muted)',
                        fontSize: 11, fontWeight: 600,
                        border: `1px solid ${i === 0 ? 'rgba(239,68,68,0.3)' : i === 1 ? 'rgba(245,158,11,0.3)' : 'var(--border)'}`,
                      }}>
                        {i + 1}
                      </span>
                    </td>

                    {/* Method badge */}
                    <td>
                      <span className={`badge method-${method.toLowerCase()}`}>{method}</span>
                    </td>

                    {/* Endpoint URL with full tooltip on hover and mini copy button */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          className="mono truncate"
                          style={{ maxWidth: 480, display: 'block', cursor: 'help' }}
                          title={ep.url} // Native browser tooltip showing full URL on hover
                        >
                          {ep.url}
                        </span>

                        <button
                          onClick={() => handleCopyUrl(ep.url)}
                          className="btn btn-ghost btn-icon btn-sm"
                          title="Copy API endpoint URL"
                          style={{
                            padding: '3px 5px',
                            height: 'auto',
                            color: copiedUrl === ep.url ? 'var(--success)' : 'var(--text-muted)',
                            border: 'none',
                            background: 'transparent',
                            flexShrink: 0,
                          }}
                        >
                          {copiedUrl === ep.url ? <Check size={12} /> : <Copy size={12} />}
                        </button>

                        {i < 3 && <span className="badge badge-hotspot" style={{ flexShrink: 0 }}>🔥 Hotspot</span>}
                      </div>
                    </td>

                    {/* CALLS (Total HTTP request invocation count) */}
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>
                      {calls.toLocaleString()}
                    </td>

                    {/* AVG DURATION (Mean latency in ms + performance bar) */}
                    <td>
                      <PerfBar ms={ep.avgDurationMs ?? 0} maxMs={maxMs} />
                    </td>

                    {/* ERRORS (Total failed HTTP requests status >= 400) */}
                    <td style={{ textAlign: 'center' }}>
                      {errors > 0 ? (
                        <span className="badge badge-danger">{errors}</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>0</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {topEndpoints.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40, fontSize: 14 }}>
                    No data yet — start sending requests to your microservice
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
