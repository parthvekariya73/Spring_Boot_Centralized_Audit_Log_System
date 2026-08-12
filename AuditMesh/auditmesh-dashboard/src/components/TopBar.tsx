import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { RefreshCw, Sun, Moon, Bell } from 'lucide-react';

// ─── Route labels ──────────────────────────────────────────────────────────────
const ROUTE_LABELS: Record<string, string> = {
  '/':          'Dashboard Overview',
  '/traces':    'Trace Explorer',
  '/waterfall': 'Trace Waterfall',
  '/instances': 'Services & Instances',
  '/analytics': 'Analytics',
  '/import':    'Log Import',
  '/settings':  'Settings',
};

interface TopBarProps {
  theme: 'dark' | 'light';
  onThemeToggle: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export default function TopBar({ theme, onThemeToggle, onRefresh, isRefreshing }: TopBarProps) {
  const location = useLocation();
  const [time, setTime] = useState(new Date());
  const [autoRefresh, setAutoRefresh] = useState(false);

  // ─── Clock ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // ─── Auto-refresh ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(onRefresh, 30_000);
    return () => clearInterval(interval);
  }, [autoRefresh, onRefresh]);

  const pageLabel = ROUTE_LABELS[location.pathname] ?? 'AuditMesh';

  return (
    <header style={{
      position: 'fixed',
      top: 0,
      left: 'var(--sidebar-width)',
      right: 0,
      height: 'var(--topbar-height)',
      background: 'var(--bg-surface)',
      borderBottom: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      zIndex: 99,
      backdropFilter: 'blur(12px)',
    }}>
      {/* Page title */}
      <div>
        <h1 style={{
          fontSize: 17,
          fontWeight: 700,
          color: 'var(--text-primary)',
          lineHeight: 1.2,
        }}>
          {pageLabel}
        </h1>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>
          {time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          {' · '}
          {time.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {/* Auto-refresh toggle */}
        <button
          id="btn-auto-refresh"
          onClick={() => setAutoRefresh(v => !v)}
          className="btn btn-ghost btn-sm"
          style={{
            fontSize: 11,
            color: autoRefresh ? 'var(--success)' : 'var(--text-muted)',
            borderColor: autoRefresh ? 'rgba(16,185,129,0.3)' : 'var(--border)',
            background: autoRefresh ? 'var(--success-bg)' : 'transparent',
          }}
          title="Toggle 30s auto-refresh"
        >
          Auto 30s
        </button>

        {/* Manual refresh */}
        <button
          id="btn-refresh"
          onClick={onRefresh}
          className="btn btn-ghost btn-icon"
          title="Refresh data"
          style={{ color: isRefreshing ? 'var(--primary-light)' : 'var(--text-secondary)' }}
        >
          <RefreshCw
            size={15}
            style={{
              animation: isRefreshing ? 'spin 0.8s linear infinite' : 'none',
            }}
          />
        </button>

        {/* Notification bell (placeholder) */}
        <button
          id="btn-notifications"
          className="btn btn-ghost btn-icon"
          title="Notifications"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Bell size={15} />
        </button>

        {/* Theme toggle */}
        <button
          id="btn-theme-toggle"
          onClick={onThemeToggle}
          className="btn btn-ghost btn-icon"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          style={{ color: 'var(--text-secondary)' }}
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
      `}</style>
    </header>
  );
}
