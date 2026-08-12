import { useEffect, useState, useCallback } from 'react';
import { analyticsApi, type AnalyticsSummary, type HourlyStat, type EndpointStat } from '../api';
import {
  Activity, AlertTriangle, Server, TrendingUp, TrendingDown, Clock
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({
  label, value, sub, icon: Icon, color, trend,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; color: string; trend?: 'up' | 'down' | null;
}) {
  return (
    <div className="kpi-card animate-fade-in">
      <div className="flex items-center justify-between mb-4" style={{ marginBottom: 14 }}>
        <div className="kpi-icon-wrapper" style={{
          background: `${color}18`,
          boxShadow: `0 0 12px ${color}20`,
        }}>
          <Icon size={20} color={color} strokeWidth={2} />
        </div>
        {trend && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 3,
            fontSize: 11, fontWeight: 600,
            color: trend === 'up' ? 'var(--success)' : 'var(--danger)',
          }}>
            {trend === 'up'
              ? <TrendingUp size={12} />
              : <TrendingDown size={12} />}
          </div>
        )}
      </div>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}

// ─── Custom Tooltip ────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-sm)',
      padding: '8px 12px',
      fontSize: 12,
    }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ color: p.color, fontWeight: 600 }}>
          {p.name}: {p.value}
        </div>
      ))}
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

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, h, e] = await Promise.all([
        analyticsApi.getSummary(),
        analyticsApi.getErrorRate(24),
        analyticsApi.getTopEndpoints(8, 'slowest'),
      ]);
      setSummary(s.data);
      setHourly(h.data);
      setTopEndpoints(e.data);
    } catch (err: any) {
      setError('Could not connect to collector. Check Settings → Collector URL.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  // ─── Loading skeleton ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="page-container animate-fade-in">
        <div className="page-header">
          <div><div className="page-title">Dashboard Overview</div></div>
        </div>
        <div className="grid-4 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="kpi-card">
              <div className="skeleton" style={{ width: 40, height: 40, borderRadius: 10, marginBottom: 14 }} />
              <div className="skeleton" style={{ width: '60%', height: 10, marginBottom: 10 }} />
              <div className="skeleton" style={{ width: '80%', height: 28, marginBottom: 8 }} />
              <div className="skeleton" style={{ width: '50%', height: 10 }} />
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
        <div className="page-header"><div><div className="page-title">Dashboard Overview</div></div></div>
        <div className="glass-card" style={{ padding: 32, textAlign: 'center' }}>
          <AlertTriangle size={40} color="var(--warning)" style={{ margin: '0 auto 12px' }} />
          <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 6 }}>Collector Unreachable</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{error}</div>
        </div>
      </div>
    );
  }

  const chartData = hourly.map(h => ({
    hour: h.hour.split('T')[1]?.slice(0, 5) ?? h.hour,
    Requests: h.total,
    Errors: h.errors,
  }));

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard Overview</div>
          <div className="page-subtitle">Real-time audit observability platform</div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <KpiCard
          label="Total Requests"
          value={summary?.totalRequests?.toLocaleString() ?? '—'}
          sub="All time"
          icon={Activity}
          color="var(--primary)"
        />
        <KpiCard
          label="Error Rate"
          value={`${summary?.errorRate?.toFixed(1) ?? '0'}%`}
          sub={`${summary?.totalErrors ?? 0} total errors`}
          icon={AlertTriangle}
          color={summary && (summary.errorRate ?? 0) > 5 ? 'var(--danger)' : 'var(--success)'}
          trend={summary && (summary.errorRate ?? 0) > 5 ? 'down' : 'up'}
        />
        <KpiCard
          label="Avg Response"
          value={`${summary?.avgResponseMs?.toFixed(0) ?? '0'}ms`}
          sub="Mean latency"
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
        {/* Request / Error timeline */}
        <div className="glass-card" style={{ padding: 24 }}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
              Request Volume (24h)
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Hourly breakdown of total requests vs errors
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="gRequests" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="var(--primary)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gErrors" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="var(--danger)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--danger)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="hour" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
              <Area type="monotone" dataKey="Requests" stroke="var(--primary)"
                strokeWidth={2} fill="url(#gRequests)" />
              <Area type="monotone" dataKey="Errors" stroke="var(--danger)"
                strokeWidth={2} fill="url(#gErrors)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Top slow endpoints */}
        <div className="glass-card" style={{ padding: 24 }}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
              Slowest Endpoints
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Average response time (ms)
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={topEndpoints.slice(0, 6).map(e => ({
              name: `${e.httpMethod} ${e.url.length > 20 ? '…' + e.url.slice(-18) : e.url}`,
              Avg: Math.round(e.avgDurationMs),
            }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: 'var(--text-muted)' }}
                angle={-25} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="Avg" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top endpoints table */}
      <div className="glass-card" style={{ padding: '0 0 8px' }}>
        <div style={{ padding: '20px 24px 12px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
            Top Slow Endpoints — Detail
          </div>
        </div>
        <div style={{ overflowX: 'auto', padding: '0 8px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Method</th>
                <th>Endpoint</th>
                <th>Calls</th>
                <th>Avg (ms)</th>
                <th>Errors</th>
              </tr>
            </thead>
            <tbody>
              {topEndpoints.map((ep, i) => (
                <tr key={i}>
                  <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                  <td>
                    <span className={`badge method-${ep.httpMethod?.toLowerCase()}`}>
                      {ep.httpMethod}
                    </span>
                  </td>
                  <td className="mono truncate" style={{ maxWidth: 280 }}>{ep.url}</td>
                  <td>{ep.callCount?.toLocaleString()}</td>
                  <td style={{ color: ep.avgDurationMs > 1000 ? 'var(--danger)' : ep.avgDurationMs > 200 ? 'var(--warning)' : 'var(--success)' }}>
                    {ep.avgDurationMs?.toFixed(0)}
                  </td>
                  <td>
                    {ep.errorCount > 0
                      ? <span className="badge badge-danger">{ep.errorCount}</span>
                      : <span style={{ color: 'var(--text-muted)' }}>0</span>}
                  </td>
                </tr>
              ))}
              {topEndpoints.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No data yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
