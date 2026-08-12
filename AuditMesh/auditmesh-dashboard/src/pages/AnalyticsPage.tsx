import { useState, useEffect, useCallback } from 'react';
import { analyticsApi, type HourlyStat, type EndpointStat } from '../api';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const COLORS = ['var(--primary)', 'var(--accent)', 'var(--success)', 'var(--warning)', 'var(--danger)', '#a78bfa', '#f472b6'];

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-sm)', padding: '8px 12px', fontSize: 12,
    }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ color: p.color ?? 'var(--text-primary)', fontWeight: 600 }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(p.value < 10 ? 2 : 0) : p.value}
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage({ refreshKey }: { refreshKey: number }) {
  const [hourly, setHourly]           = useState<HourlyStat[]>([]);
  const [slowEps, setSlowEps]         = useState<EndpointStat[]>([]);
  const [busiestEps, setBusiestEps]   = useState<EndpointStat[]>([]);
  const [histogram, setHistogram]     = useState<Record<string, number>>({});
  const [loading, setLoading]         = useState(true);
  const [hours, setHours]             = useState(24);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [h, slow, busy, hist] = await Promise.all([
        analyticsApi.getErrorRate(hours),
        analyticsApi.getTopEndpoints(10, 'slowest'),
        analyticsApi.getTopEndpoints(10, 'busiest'),
        analyticsApi.getResponseHistogram(),
      ]);
      setHourly(h.data);
      setSlowEps(slow.data);
      setBusiestEps(busy.data);
      setHistogram(hist.data);
    } catch { /* collector offline */ }
    finally { setLoading(false); }
  }, [hours, refreshKey]);

  useEffect(() => { load(); }, [load]);

  const errorRateData = hourly.map(h => ({
    time: h.hour.split('T')[1]?.slice(0, 5) ?? h.hour,
    'Error Rate %': +(h.errorRate?.toFixed(2) ?? 0),
    Requests: h.total,
    Errors: h.errors,
  }));

  const histogramData = Object.entries(histogram).map(([bucket, count]) => ({
    bucket, count,
  }));

  const pieData = histogramData.map(d => ({ name: d.bucket, value: d.count }));

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">Analytics</div>
          <div className="page-subtitle">Performance, error rate, and latency distribution</div>
        </div>
        <div className="flex gap-2">
          {[6, 12, 24, 48, 168].map(h => (
            <button
              key={h}
              id={`btn-hours-${h}`}
              className={`btn btn-sm ${hours === h ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setHours(h)}
            >
              {h < 24 ? `${h}h` : h < 168 ? `${h / 24}d` : '7d'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid-2" style={{ marginBottom: 24 }}>
          {[...Array(4)].map((_, i) => (
            <div key={i} className="glass-card" style={{ padding: 24 }}>
              <div className="skeleton" style={{ height: 200, borderRadius: 8 }} />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Error Rate Area Chart */}
          <div className="glass-card" style={{ padding: 24, marginBottom: 20 }}>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 16, color: 'var(--text-primary)' }}>
              Error Rate Timeline
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={errorRateData}>
                <defs>
                  <linearGradient id="gRate" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="var(--danger)" stopOpacity={0.3} />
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
          </div>

          <div className="grid-2" style={{ marginBottom: 20 }}>
            {/* Slowest endpoints */}
            <div className="glass-card" style={{ padding: 24 }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 16, color: 'var(--text-primary)' }}>
                Slowest Endpoints (Avg ms)
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={slowEps.slice(0, 8).map(e => ({
                    name: (e.url ?? '').length > 22 ? '…' + (e.url ?? '').slice(-20) : (e.url ?? ''),
                    Avg: Math.round(e.avgDurationMs ?? 0),
                  }))}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} width={120} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="Avg" fill="var(--warning)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Busiest endpoints */}
            <div className="glass-card" style={{ padding: 24 }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 16, color: 'var(--text-primary)' }}>
                Busiest Endpoints (Request count)
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={busiestEps.slice(0, 8).map(e => ({
                    name: (e.url ?? '').length > 22 ? '…' + (e.url ?? '').slice(-20) : (e.url ?? ''),
                    Calls: e.callCount ?? 0,
                  }))}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} width={120} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="Calls" fill="var(--primary)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Response time histogram */}
          <div className="grid-2" style={{ marginBottom: 20 }}>
            <div className="glass-card" style={{ padding: 24 }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 16, color: 'var(--text-primary)' }}>
                Response Time Histogram
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={histogramData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {histogramData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-card" style={{ padding: 24 }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 16, color: 'var(--text-primary)' }}>
                Latency Distribution
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={90}
                    dataKey="value" label={({ name, percent }: { name?: string; percent?: number }) =>
                      `${name ?? ''}: ${((percent ?? 0) * 100).toFixed(0)}%`}
                    labelLine={false}>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
