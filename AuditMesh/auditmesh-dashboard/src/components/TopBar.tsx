import { useState, useEffect, useRef } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { RefreshCw, ChevronDown, ChevronRight, Home, Palette, Check } from 'lucide-react';
import type { Theme } from '../App';

// ─── Route breadcrumbs config ──────────────────────────────────────────────────
const ROUTE_INFO: Record<string, { label: string; parent?: string }> = {
  '/':          { label: 'Overview' },
  '/traces':    { label: 'Trace Explorer' },
  '/waterfall': { label: 'Trace Waterfall', parent: 'Traces' },
  '/instances': { label: 'Services & Instances' },
  '/analytics': { label: 'Analytics' },
  '/import':    { label: 'Log Import' },
  '/settings':  { label: 'Settings' },
};

// ─── Theme dropdown items ──────────────────────────────────────────────────────
const THEMES: { id: Theme; label: string; desc: string; color: string; emoji: string }[] = [
  {
    id: 'midnight',
    label: 'Midnight (Dark)',
    desc: 'Deep space violet & cyan glass',
    color: '#7c3aed',
    emoji: '🌌',
  },
  {
    id: 'light',
    label: 'Light Mode',
    desc: 'Clean & bright glassmorphism',
    color: '#6d28d9',
    emoji: '☀️',
  },
];

interface TopBarProps {
  theme: Theme;
  onThemeChange: (t: Theme) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export default function TopBar({ theme, onThemeChange, onRefresh, isRefreshing }: TopBarProps) {
  const location = useLocation();
  const [time, setTime] = useState(new Date());
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  // ─── Close dropdown on outside click ─────────────────────────────────────────
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setThemeDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  let routeInfo = ROUTE_INFO[location.pathname];
  if (!routeInfo) {
    if (location.pathname.startsWith('/traces/')) {
      const id = location.pathname.replace('/traces/', '');
      routeInfo = { label: `Trace ${id.slice(0, 16)}…`, parent: 'Trace Explorer' };
    } else if (location.pathname.startsWith('/waterfall/')) {
      const id = location.pathname.replace('/waterfall/', '');
      routeInfo = { label: `Trace ${id.slice(0, 16)}…`, parent: 'Waterfall' };
    } else {
      routeInfo = { label: 'Dashboard' };
    }
  }
  const currentThemeObj = THEMES.find(t => t.id === theme) ?? THEMES[0];

  return (
    <header style={{
      position: 'fixed',
      top: 0,
      left: 'var(--sidebar-width)',
      right: 0,
      height: 'var(--topbar-height)',
      background: 'var(--topbar-bg)',
      borderBottom: '1.5px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      zIndex: 99,
      backdropFilter: 'blur(16px)',
      transition: 'background var(--transition-slow), border-color var(--transition-slow)',
    }}>

      {/* ─── Breadcrumbs (No duplicate page title) ─── */}
      <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13 }}>
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            color: 'var(--text-secondary)',
            textDecoration: 'none',
            fontWeight: 500,
            transition: 'color var(--transition)',
          }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
        >
          <Home size={14} style={{ color: 'var(--primary-light)' }} />
          <span>AuditMesh</span>
        </Link>

        <ChevronRight size={13} style={{ color: 'var(--text-muted)' }} />

        {routeInfo.parent && (
          <>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
              {routeInfo.parent}
            </span>
            <ChevronRight size={13} style={{ color: 'var(--text-muted)' }} />
          </>
        )}

        <span style={{
          color: 'var(--text-primary)',
          fontWeight: 500,
          fontFamily: "'Outfit', 'Inter', sans-serif",
          letterSpacing: '-0.01em',
          fontSize: 13.5,
        }}>
          {routeInfo.label}
        </span>

        <span style={{
          width: 3,
          height: 3,
          borderRadius: '50%',
          background: 'var(--border)',
          margin: '0 6px',
        }} />

        <span style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 11,
          color: 'var(--text-muted)',
          fontWeight: 500,
        }}>
          {time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      </nav>

      {/* ─── Actions & Controls ─── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>

        {/* Auto-refresh toggle */}
        <button
          id="btn-auto-refresh"
          onClick={() => setAutoRefresh(v => !v)}
          className="btn btn-sm"
          style={{
            fontSize: 12,
            fontWeight: 500,
            borderWidth: 1.5,
            borderStyle: 'solid',
            color: autoRefresh ? '#10b981' : 'var(--text-primary)',
            borderColor: autoRefresh ? '#10b981' : 'var(--border-hover)',
            background: autoRefresh ? 'var(--success-bg)' : 'var(--bg-card)',
            boxShadow: autoRefresh ? '0 0 10px rgba(16, 185, 129, 0.25)' : 'var(--shadow-sm)',
          }}
          title="Toggle 30s auto-refresh"
        >
          <span style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: autoRefresh ? '#10b981' : 'var(--text-primary)',
            display: 'inline-block',
            boxShadow: autoRefresh ? '0 0 6px #10b981' : 'none',
          }} />
          Auto 30s
        </button>

        {/* Manual refresh */}
        <button
          id="btn-refresh"
          onClick={onRefresh}
          className="btn btn-ghost btn-icon"
          title="Refresh data"
          style={{
            color: isRefreshing ? 'var(--primary-light)' : 'var(--text-primary)',
            borderWidth: 1.5,
          }}
        >
          <RefreshCw
            size={16}
            style={{ animation: isRefreshing ? 'spin 0.8s linear infinite' : 'none' }}
          />
        </button>

        {/* Divider */}
        <div style={{ width: 1.5, height: 24, background: 'var(--border)', margin: '0 2px' }} />

        {/* ─── Theme Dropdown Menu ─── */}
        <div ref={dropdownRef} style={{ position: 'relative' }}>
          <button
            id="btn-theme-dropdown"
            onClick={() => setThemeDropdownOpen(v => !v)}
            className="btn btn-ghost btn-sm"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              borderWidth: 1.5,
              fontWeight: 500,
              fontSize: 12.5,
              color: 'var(--text-primary)',
              borderColor: themeDropdownOpen ? 'var(--primary)' : 'var(--border)',
              background: themeDropdownOpen ? 'var(--bg-card-hover)' : 'var(--bg-card)',
            }}
            title="Select visual theme"
          >
            <span style={{ fontSize: 13 }}>{currentThemeObj.emoji}</span>
            <span style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: currentThemeObj.color,
              boxShadow: `0 0 8px ${currentThemeObj.color}`,
              display: 'inline-block',
            }} />
            <span style={{ color: 'var(--text-primary)' }}>{currentThemeObj.label.split(' ')[0]}</span>
            <ChevronDown size={14} style={{
              color: 'var(--text-secondary)',
              transform: themeDropdownOpen ? 'rotate(180deg)' : 'none',
              transition: 'transform var(--transition)',
            }} />
          </button>

          {/* Dropdown Menu Popover */}
          {themeDropdownOpen && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              width: 230,
              background: 'var(--bg-surface)',
              border: '1.5px solid var(--border-hover)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--glass-shadow)',
              backdropFilter: 'blur(20px)',
              padding: '6px',
              zIndex: 200,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              animation: 'fadeIn 180ms ease both',
            }}>
              <div style={{
                padding: '6px 10px 4px',
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}>
                <Palette size={12} />
                <span>Select Theme</span>
              </div>

              {THEMES.map(t => {
                const isCurrent = theme === t.id;
                return (
                  <button
                    key={t.id}
                    id={`dropdown-theme-${t.id}`}
                    onClick={() => {
                      onThemeChange(t.id);
                      setThemeDropdownOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid transparent',
                      background: isCurrent ? 'var(--primary-glow)' : 'transparent',
                      borderColor: isCurrent ? 'var(--border-active)' : 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                      transition: 'all var(--transition)',
                    }}
                    onMouseEnter={e => {
                      if (!isCurrent) {
                        e.currentTarget.style.background = 'var(--bg-card-hover)';
                      }
                    }}
                    onMouseLeave={e => {
                      if (!isCurrent) {
                        e.currentTarget.style.background = 'transparent';
                      }
                    }}
                  >
                    <span style={{ fontSize: 15 }}>{t.emoji}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        fontSize: 12.5,
                        fontWeight: isCurrent ? 700 : 500,
                        color: isCurrent ? 'var(--primary-light)' : 'var(--text-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}>
                        <span>{t.label}</span>
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 1 }}>
                        {t.desc}
                      </div>
                    </div>
                    {isCurrent && (
                      <Check size={14} style={{ color: 'var(--primary-light)' }} />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </header>
  );
}
