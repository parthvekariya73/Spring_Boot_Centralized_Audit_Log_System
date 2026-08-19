import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyticsApi, type HourlyStat, type EndpointStat } from '../api';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  Activity, BarChart2, PieChart as PieIcon, Clock,
  ArrowRight, Flame, Copy, Check
} from 'lucide-react';


interface NormalizedEndpoint {
  url: string;
  method: string;
  calls: number;
  avgMs: number;
  maxMs: number;
}

function normalizeEndpoints(eps: EndpointStat[]): NormalizedEndpoint[] {
  const httpMethods = new Set(['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD']);

  return eps.map(e => {
    let rawUrl = (e.url || '').trim();
    let rawMethod = (e.method || 'GET').trim();

    // Check if url and method were swapped
    if (httpMethods.has(rawUrl.toUpperCase()) && !httpMethods.has(rawMethod.toUpperCase())) {
      const temp = rawUrl;
      rawUrl = rawMethod;
      rawMethod = temp;
    }

    // Default method if none
    if (!httpMethods.has(rawMethod.toUpperCase())) {
      rawMethod = 'GET';
    }

    return {
      url: rawUrl || '/unknown',
      method: rawMethod.toUpperCase(),
      calls: e.requestCount ?? e.callCount ?? 0,
      avgMs: Math.round(e.avgDurationMs ?? 0),
      maxMs: Math.round(e.maxDurationMs ?? 0),
    };
  });
}

function ChartEmptyState({ icon: Icon, title, desc, height = 240 }: { icon: any; title: string; desc: string; height?: number }) {
  return (
    <div style={{
      height,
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
        width: 42, height: 42,
        borderRadius: 11,
        background: 'rgba(124, 58, 237, 0.12)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 10,
        color: 'var(--primary-light)',
      }}>
        <Icon size={20} />
      </div>
      <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>
        {title}
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', maxWidth: 320, lineHeight: 1.4 }}>
        {desc}
      </div>
    </div>
  );
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-sm)', padding: '8px 12px', fontSize: 12,
      boxShadow: 'var(--glass-shadow)',
    }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4, fontWeight: 600 }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ color: p.color ?? 'var(--text-primary)', fontWeight: 600 }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
        </div>
      ))}
    </div>
  );
}

// ─── Ranked Endpoint Leaderboard Component ───────────────────────────────────
function EndpointLeaderboard({
  title,
  subtitle,
  icon: Icon,
  data,
  type,
}: {
  title: string;
  subtitle: string;
  icon: any;
  data: NormalizedEndpoint[];
  type: 'slowest' | 'busiest';
}) {
  const navigate = useNavigate();
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const maxValue = useMemo(() => {
    if (data.length === 0) return 1;
    return Math.max(...data.map(d => (type === 'slowest' ? d.avgMs : d.calls)), 1);
  }, [data, type]);

  const copyUrl = (url: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 1800);
  };

  const getMethodBadgeClass = (m: string) => {
    switch (m.toUpperCase()) {
      case 'GET': return 'badge-method-get';
      case 'POST': return 'badge-method-post';
      case 'PUT': return 'badge-method-put';
      case 'DELETE': return 'badge-method-delete';
      case 'PATCH': return 'badge-method-patch';
      default: return 'badge-primary';
    }
  };

  return (
    <div className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header with Title + Subtitle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 36,
          height: 36,
          borderRadius: 'var(--radius-sm)',
          background: type === 'slowest' ? 'rgba(245, 158, 11, 0.12)' : 'rgba(99, 102, 241, 0.12)',
          color: type === 'slowest' ? 'var(--warning)' : 'var(--primary-light)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Icon size={18} />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-primary)' }}>
            {title}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
            {subtitle}
          </div>
        </div>
      </div>

      {/* Content: Ranked List Leaderboard */}
      {data.length === 0 ? (
        <ChartEmptyState
          icon={Icon}
          title={type === 'slowest' ? 'No Latency Benchmarks' : 'No Endpoint Traffic'}
          desc="Endpoint metrics will populate automatically once HTTP requests are recorded."
          height={260}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {data.slice(0, 7).map((ep, idx) => {
            const currentVal = type === 'slowest' ? ep.avgMs : ep.calls;
            const pct = Math.max(8, (currentVal / maxValue) * 100);

            const isTop1 = idx === 0;
            const isTop2 = idx === 1;
            const isTop3 = idx === 2;

            return (
              <div
                key={`${ep.method}-${ep.url}-${idx}`}
                onClick={() => navigate(`/traces?search=${encodeURIComponent(ep.url)}`)}
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all var(--transition)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--border-active)';
                  e.currentTarget.style.background = 'var(--bg-card-hover)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.background = 'var(--bg-surface)';
                }}
              >
                {/* Progress bar fill background */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: 0,
                  width: `${pct}%`,
                  background: type === 'slowest'
                    ? 'linear-gradient(90deg, rgba(245, 158, 11, 0.08), rgba(239, 68, 68, 0.12))'
                    : 'linear-gradient(90deg, rgba(99, 102, 241, 0.08), rgba(6, 182, 212, 0.12))',
                  pointerEvents: 'none',
                  zIndex: 0,
                  borderRadius: 'var(--radius-sm)',
                }} />

                {/* Top Row: Rank + Method + Endpoint URL + Value Pill */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  zIndex: 1,
                  position: 'relative',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, flex: 1 }}>
                    {/* Rank Badge */}
                    <span style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 10.5,
                      fontWeight: 800,
                      width: 22,
                      height: 22,
                      borderRadius: 4,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      background: isTop1
                        ? 'rgba(245, 158, 11, 0.2)'
                        : isTop2
                        ? 'rgba(148, 163, 184, 0.2)'
                        : isTop3
                        ? 'rgba(217, 119, 6, 0.2)'
                        : 'var(--bg-card)',
                      color: isTop1
                        ? '#f59e0b'
                        : isTop2
                        ? '#94a3b8'
                        : isTop3
                        ? '#d97706'
                        : 'var(--text-muted)',
                      border: `1px solid ${
                        isTop1
                          ? 'rgba(245, 158, 11, 0.4)'
                          : isTop2
                          ? 'rgba(148, 163, 184, 0.4)'
                          : isTop3
                          ? 'rgba(217, 119, 6, 0.4)'
                          : 'var(--border)'
                      }`,
                    }}>
                      #{idx + 1}
                    </span>

                    {/* Method Badge */}
                    <span className={`badge ${getMethodBadgeClass(ep.method)}`} style={{ fontSize: 10, padding: '1px 6px', flexShrink: 0 }}>
                      {ep.method}
                    </span>

                    {/* Endpoint Path with Full Tooltip */}
                    <span
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      title={ep.url}
                    >
                      {ep.url}
                    </span>

                    {/* Copy Button */}
                    <button
                      type="button"
                      onClick={e => copyUrl(ep.url, e)}
                      className="btn btn-ghost btn-icon btn-sm"
                      style={{ padding: 2, height: 'auto', flexShrink: 0, color: copiedUrl === ep.url ? 'var(--success)' : 'var(--text-muted)' }}
                      title="Copy endpoint path"
                    >
                      {copiedUrl === ep.url ? <Check size={11} /> : <Copy size={11} />}
                    </button>
                  </div>

                  {/* Right: Metric Value Pill */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    {type === 'slowest' ? (
                      <span style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: 12,
                        fontWeight: 700,
                        color: ep.avgMs >= 500 ? 'var(--danger)' : ep.avgMs >= 200 ? 'var(--warning)' : 'var(--primary-light)',
                        background: 'var(--bg-elevated)',
                        padding: '2px 8px',
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                      }}>
                        {ep.avgMs.toLocaleString()} ms <span style={{ fontSize: 10, fontWeight: 500, color: 'var(--text-muted)' }}>avg</span>
                      </span>
                    ) : (
                      <span style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: 12,
                        fontWeight: 700,
                        color: 'var(--primary-light)',
                        background: 'var(--bg-elevated)',
                        padding: '2px 8px',
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                      }}>
                        {ep.calls.toLocaleString()} <span style={{ fontSize: 10, fontWeight: 500, color: 'var(--text-muted)' }}>calls</span>
                      </span>
                    )}

                    <ArrowRight size={12} style={{ color: 'var(--text-muted)' }} />
                  </div>
                </div>

                {/* Sub row: Secondary Metrics & Latency Bar */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 11,
                  color: 'var(--text-muted)',
                  zIndex: 1,
                  position: 'relative',
                  paddingLeft: 29,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {type === 'slowest' ? (
                      <>
                        <span>Calls: <strong style={{ color: 'var(--text-secondary)' }}>{ep.calls}</strong></span>
                        {ep.maxMs > 0 && <span>Max: <strong style={{ color: 'var(--text-secondary)' }}>{ep.maxMs}ms</strong></span>}
                      </>
                    ) : (
                      <>
                        <span>Avg Latency: <strong style={{ color: 'var(--text-secondary)' }}>{ep.avgMs}ms</strong></span>
                        {ep.maxMs > 0 && <span>Max: <strong style={{ color: 'var(--text-secondary)' }}>{ep.maxMs}ms</strong></span>}
                      </>
                    )}
                  </div>
                  <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                    Click to view traces →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Analytics Main Page ───────────────────────────────────────────────────────
export default function AnalyticsPage({ refreshKey }: { refreshKey: number }) {
  const [hourly, setHourly]                 = useState<HourlyStat[]>([]);
  const [slowEps, setSlowEps]               = useState<EndpointStat[]>([]);
  const [busiestEps, setBusiestEps]         = useState<EndpointStat[]>([]);
  const [histogram, setHistogram]           = useState<Record<string, number>>({});
  const [initialLoading, setInitialLoading] = useState(true);
  const [errorRateLoading, setErrorRateLoading] = useState(false);
  const [hours, setHours]                   = useState(24);

  // Load general analytics data (slowest/busiest endpoints, histogram) once or on manual refresh
  const loadGeneralData = useCallback(async () => {
    try {
      const [slow, busy, hist] = await Promise.all([
        analyticsApi.getTopEndpoints(10, 'slowest'),
        analyticsApi.getTopEndpoints(10, 'busiest'),
        analyticsApi.getResponseHistogram(),
      ]);
      setSlowEps(slow.data || []);
      setBusiestEps(busy.data || []);
      setHistogram(hist.data || {});
    } catch { /* collector offline */ }
  }, []);

  // Load error rate data independently when time filter changes
  const loadErrorRate = useCallback(async (h: number) => {
    setErrorRateLoading(true);
    try {
      const res = await analyticsApi.getErrorRate(h);
      setHourly(res.data || []);
    } catch { /* collector offline */ }
    finally { setErrorRateLoading(false); }
  }, []);

  // Initial page load
  useEffect(() => {
    setInitialLoading(true);
    Promise.all([loadGeneralData(), loadErrorRate(hours)]).finally(() => {
      setInitialLoading(false);
    });
  }, [refreshKey, loadGeneralData]);

  // When time range filter changes, ONLY fetch error rate
  const handleHoursChange = (newHours: number) => {
    if (newHours === hours) return;
    setHours(newHours);
    loadErrorRate(newHours);
  };

  const normalizedSlowEps = useMemo(() => normalizeEndpoints(slowEps), [slowEps]);
  const normalizedBusiestEps = useMemo(() => normalizeEndpoints(busiestEps), [busiestEps]);

  const errorRateData = hourly.map(h => ({
    time: h.hour.split('T')[1]?.slice(0, 5) ?? h.hour,
    'Error Rate %': +((h.errorRatePct ?? h.errorRate ?? 0).toFixed(2)),
    Requests: h.total,
    Errors: h.errors,
  }));

  const histogramData = Object.entries(histogram).map(([bucket, count]) => ({
    bucket, count,
  }));

  const pieData = histogramData.map(d => ({ name: d.bucket, value: d.count }));

  return (
    <div className="page-container animate-fade-in" style={{ maxWidth: 1440 }}>
      {/* Page Header */}
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Activity size={24} style={{ color: 'var(--primary-light)' }} />
            <span>Analytics &amp; Performance</span>
          </div>
          <div className="page-subtitle">Endpoint latency, call volume, error rate trends, and distribution</div>
        </div>
      </div>

      {initialLoading ? (
        <div className="grid-2" style={{ marginBottom: 24, gap: 20 }}>
          {[...Array(4)].map((_, i) => (
            <div key={i} className="glass-card" style={{ padding: 24 }}>
              <div className="skeleton" style={{ height: 220, borderRadius: 8 }} />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* ─── Error Rate Area Chart Card with Time Filters ─── */}
          <div className="glass-card" style={{ padding: 24, marginBottom: 24 }}>
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 16,
              marginBottom: 16,
              flexWrap: 'wrap',
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
                  Error Rate Timeline &amp; Traffic Volume
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  Hourly request traffic and failure percentages over the selected {hours < 24 ? `${hours} hours` : `${hours / 24} days`}
                </div>
              </div>

              {/* Time Range Filter Buttons moved into this card */}
              <div style={{
                display: 'flex',
                background: 'var(--bg-surface)',
                padding: 3,
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
                gap: 2,
              }}>
                {[6, 12, 24, 48, 168].map(h => (
                  <button
                    key={h}
                    id={`btn-hours-${h}`}
                    className={`btn btn-sm ${hours === h ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => handleHoursChange(h)}
                    style={{
                      fontSize: 11.5,
                      padding: '4px 10px',
                      height: 'auto',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    {h < 24 ? `${h}h` : h < 168 ? `${h / 24}d` : '7d'}
                  </button>
                ))}
              </div>
            </div>

            {errorRateLoading ? (
              <div style={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="skeleton" style={{ height: 200, width: '100%', borderRadius: 8 }} />
              </div>
            ) : errorRateData.length > 0 && errorRateData.some(d => d.Requests > 0 || d.Errors > 0) ? (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={errorRateData}>
                  <defs>
                    <linearGradient id="gRate" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="var(--danger)" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="var(--danger)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                  <Area type="monotone" dataKey="Error Rate %" stroke="var(--danger)"
                    strokeWidth={2} fill="url(#gRate)" />
                  <Area type="monotone" dataKey="Requests" stroke="var(--primary)"
                    strokeWidth={1.5} fill="none" strokeDasharray="4 2" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmptyState
                icon={Activity}
                title="No Error Rate Data"
                desc={`No request traffic or errors recorded in the selected ${hours < 24 ? `${hours} hours` : `${hours / 24} days`} window.`}
                height={240}
              />
            )}
          </div>

          {/* ─── Slowest & Busiest Endpoints Leaderboards ─── */}
          <div className="grid-2" style={{ marginBottom: 24, gap: 20 }}>
            {/* Slowest Endpoints */}
            <EndpointLeaderboard
              title="Slowest Endpoints"
              subtitle="Ranked by average execution duration"
              icon={Clock}
              data={normalizedSlowEps}
              type="slowest"
            />

            {/* Busiest Endpoints */}
            <EndpointLeaderboard
              title="Busiest Endpoints"
              subtitle="Ranked by total incoming request volume"
              icon={Flame}
              data={normalizedBusiestEps}
              type="busiest"
            />
          </div>

          {/* ─── Latency Histogram & SLA Distribution ─── */}
          <div className="grid-2" style={{ marginBottom: 24, gap: 20 }}>
            {/* Response Time Histogram */}
            <div className="glass-card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-primary)' }}>
                  Response Time Histogram
                </div>
                <span className="badge badge-primary" style={{ fontSize: 11, padding: '2px 8px' }}>
                  {Object.values(histogram).reduce((a, b) => a + b, 0)} Total Traces
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 18 }}>
                Request volume grouped across response duration tiers
              </div>

              {histogramData.length > 0 && histogramData.some(d => d.count > 0) ? (
                <ResponsiveContainer width="100%" height={230}>
                  <BarChart data={histogramData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="bucket"
                      tick={{ fontSize: 11, fill: 'var(--text-secondary)', fontFamily: "'JetBrains Mono', monospace" }}
                      axisLine={{ stroke: 'var(--border)' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="count" name="Trace Count" radius={[6, 6, 0, 0]}>
                      {histogramData.map((entry) => (
                        <Cell
                          key={entry.bucket}
                          fill={
                            entry.bucket === '0-10ms' ? '#10b981' :
                            entry.bucket === '10-50ms' ? '#06b6d4' :
                            entry.bucket === '50-100ms' ? '#3b82f6' :
                            entry.bucket === '100-500ms' ? '#8b5cf6' :
                            entry.bucket === '500ms-1s' ? '#f59e0b' :
                            '#ef4444'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmptyState
                  icon={BarChart2}
                  title="No Latency Histogram Data"
                  desc="Response time distribution bins will populate automatically."
                  height={230}
                />
              )}
            </div>

            {/* Latency SLA Breakdown Donut + Legend Table */}
            <div className="glass-card" style={{ padding: 24 }}>
              <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 4, color: 'var(--text-primary)' }}>
                Latency SLA Distribution
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
                Proportional breakdown of request latency buckets
              </div>

              {pieData.length > 0 && pieData.some(d => d.value > 0) ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                  {/* Left: Donut Chart with Center Metric */}
                  <div style={{ position: 'relative', width: 170, height: 170, flexShrink: 0, margin: '0 auto' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={74}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {pieData.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={
                                entry.name === '0-10ms' ? '#10b981' :
                                entry.name === '10-50ms' ? '#06b6d4' :
                                entry.name === '50-100ms' ? '#3b82f6' :
                                entry.name === '100-500ms' ? '#8b5cf6' :
                                entry.name === '500ms-1s' ? '#f59e0b' :
                                '#ef4444'
                              }
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      textAlign: 'center',
                      pointerEvents: 'none',
                    }}>
                      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'JetBrains Mono', monospace" }}>
                        {pieData.reduce((acc, curr) => acc + curr.value, 0)}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        Traces
                      </div>
                    </div>
                  </div>

                  {/* Right: Clean SLA Breakdown List */}
                  <div style={{
                    flex: 1,
                    minWidth: 200,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}>
                    {pieData.map((entry) => {
                      const total = pieData.reduce((acc, curr) => acc + curr.value, 0);
                      const pct = total > 0 ? ((entry.value / total) * 100).toFixed(0) : '0';
                      const color =
                        entry.name === '0-10ms' ? '#10b981' :
                        entry.name === '10-50ms' ? '#06b6d4' :
                        entry.name === '50-100ms' ? '#3b82f6' :
                        entry.name === '100-500ms' ? '#8b5cf6' :
                        entry.name === '500ms-1s' ? '#f59e0b' :
                        '#ef4444';

                      return (
                        <div
                          key={entry.name}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '4px 8px',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border)',
                            fontSize: 11.5,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <span style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              backgroundColor: color,
                              flexShrink: 0,
                            }} />
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", color: 'var(--text-primary)', fontWeight: 600 }}>
                              {entry.name}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                              {entry.value} {entry.value === 1 ? 'trace' : 'traces'}
                            </span>
                            <span style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              color,
                              fontFamily: "'JetBrains Mono', monospace",
                              background: 'var(--bg-card)',
                              padding: '1px 5px',
                              borderRadius: 4,
                            }}>
                              {pct}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <ChartEmptyState
                  icon={PieIcon}
                  title="No Latency Distribution"
                  desc="Percentage breakdown will appear as requests are classified."
                  height={230}
                />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

