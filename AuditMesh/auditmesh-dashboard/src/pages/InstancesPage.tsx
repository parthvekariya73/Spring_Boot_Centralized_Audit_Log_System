import { useState, useEffect, useCallback } from 'react';
import { instancesApi, type ApplicationInstance } from '../api';
import { Server, Wifi, WifiOff, RefreshCw, Trash2 } from 'lucide-react';

function InstanceCard({ instance, onDeregister }: {
  instance: ApplicationInstance;
  onDeregister: (id: string) => void;
}) {
  const isActive  = instance.status === 'ACTIVE';
  const lastSeen  = new Date(instance.lastHeartbeat);
  const secondsAgo = Math.floor((Date.now() - lastSeen.getTime()) / 1000);
  const timeAgo = secondsAgo < 60
    ? `${secondsAgo}s ago`
    : secondsAgo < 3600
    ? `${Math.floor(secondsAgo / 60)}m ago`
    : `${Math.floor(secondsAgo / 3600)}h ago`;

  return (
    <div className="glass-card interactive" style={{ padding: 20 }}>
      {/* Header */}
      <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            background: isActive ? 'var(--success-bg)' : 'rgba(255,255,255,0.06)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Server size={18} color={isActive ? 'var(--success)' : 'var(--text-muted)'} strokeWidth={2} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
              {instance.applicationName}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {instance.applicationVersion ?? 'unknown'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <div className={`status-dot ${isActive ? 'active' : 'offline'}`} />
          </div>
          <span style={{
            fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
            color: isActive ? 'var(--success)' : 'var(--text-muted)',
            letterSpacing: '0.06em',
          }}>
            {instance.status}
          </span>
        </div>
      </div>

      {/* Meta grid */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr',
        gap: 10, marginBottom: 14,
      }}>
        {[
          { label: 'Instance ID', value: instance.instanceId?.slice(0, 20) + '…', mono: true },
          { label: 'Environment', value: instance.environment },
          { label: 'Hostname', value: instance.hostname ?? '—' },
          { label: 'IP Address', value: instance.ipAddress ?? '—' },
        ].map(({ label, value, mono }) => (
          <div key={label}>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>
              {label}
            </div>
            <div style={{
              fontSize: 12, color: 'var(--text-primary)',
              fontFamily: mono ? '"JetBrains Mono", monospace' : undefined,
            }}>
              {value}
            </div>
          </div>
        ))}
      </div>

      {/* Stats */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 8,
        background: 'var(--bg-card)',
        borderRadius: 'var(--radius-sm)',
        padding: 12,
        marginBottom: 14,
      }}>
        {[
          { label: 'Requests', value: instance.requestCount?.toLocaleString() ?? '0' },
          { label: 'Errors', value: instance.errorCount?.toLocaleString() ?? '0', danger: (instance.errorCount ?? 0) > 0 },
          { label: 'Avg ms', value: instance.avgResponseMs?.toFixed(0) ?? '0' },
        ].map(({ label, value, danger }) => (
          <div key={label} style={{ textAlign: 'center' }}>
            <div style={{
              fontSize: 15, fontWeight: 700,
              color: danger ? 'var(--danger)' : 'var(--text-primary)',
            }}>
              {value}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-muted)' }}>
          {isActive ? <Wifi size={12} color="var(--success)" /> : <WifiOff size={12} />}
          Last heartbeat {timeAgo}
        </div>
        <button
          id={`btn-deregister-${instance.instanceId?.slice(0, 8)}`}
          className="btn btn-ghost btn-icon btn-sm"
          title="Deregister instance"
          onClick={() => onDeregister(instance.instanceId)}
          style={{ color: 'var(--text-muted)' }}
        >
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
}

// ─── Instances Page ────────────────────────────────────────────────────────────
export default function InstancesPage({ refreshKey }: { refreshKey: number }) {
  const [instances, setInstances] = useState<ApplicationInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'OFFLINE'>('ALL');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await instancesApi.list();
      setInstances(res.data);
    } catch {
      setInstances([]);
    } finally {
      setLoading(false);
    }
  }, [refreshKey]);

  useEffect(() => { load(); }, [load]);

  const handleDeregister = async (instanceId: string) => {
    if (!confirm('Mark this instance as offline?')) return;
    try {
      await instancesApi.deregister(instanceId);
      load();
    } catch { /* ignore */ }
  };

  const displayed = filter === 'ALL'
    ? instances
    : instances.filter(i => i.status === filter);

  const activeCount  = instances.filter(i => i.status === 'ACTIVE').length;
  const offlineCount = instances.filter(i => i.status === 'OFFLINE').length;

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">Services & Instances</div>
          <div className="page-subtitle">
            {activeCount} active · {offlineCount} offline · {instances.length} total
          </div>
        </div>
        <div className="flex gap-2">
          {(['ALL', 'ACTIVE', 'OFFLINE'] as const).map(f => (
            <button
              key={f}
              id={`btn-filter-${f.toLowerCase()}`}
              className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
          <button id="btn-refresh-instances" className="btn btn-ghost btn-sm" onClick={load}>
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card" style={{ padding: 20 }}>
              <div className="skeleton" style={{ height: 40, borderRadius: 8, marginBottom: 14 }} />
              <div className="skeleton" style={{ height: 60, borderRadius: 8, marginBottom: 14 }} />
              <div className="skeleton" style={{ height: 40, borderRadius: 8 }} />
            </div>
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="glass-card" style={{ padding: 60, textAlign: 'center' }}>
          <Server size={40} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
          <div style={{ color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>
            No instances found
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Start a microservice with the auditmesh-starter to see instances here.
          </div>
        </div>
      ) : (
        <div className="grid-3">
          {displayed.map(instance => (
            <InstanceCard
              key={instance.instanceId}
              instance={instance}
              onDeregister={handleDeregister}
            />
          ))}
        </div>
      )}
    </div>
  );
}
