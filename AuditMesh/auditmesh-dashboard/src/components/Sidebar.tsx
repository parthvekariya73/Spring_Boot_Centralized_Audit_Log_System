import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  GitBranch,
  Server,
  BarChart3,
  Upload,
  Settings,
  Activity,
  ChevronRight,
} from 'lucide-react';

// ─── Nav Items ────────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { to: '/',           icon: LayoutDashboard, label: 'Overview',      id: 'nav-overview' },
  { to: '/traces',     icon: Search,          label: 'Trace Explorer', id: 'nav-traces' },
  { to: '/waterfall',  icon: GitBranch,       label: 'Waterfall',     id: 'nav-waterfall' },
  { to: '/instances',  icon: Server,          label: 'Instances',     id: 'nav-instances' },
  { to: '/analytics',  icon: BarChart3,       label: 'Analytics',     id: 'nav-analytics' },
  { to: '/import',     icon: Upload,          label: 'Log Import',    id: 'nav-import' },
  { to: '/settings',   icon: Settings,        label: 'Settings',      id: 'nav-settings' },
];

// ─── Sidebar ──────────────────────────────────────────────────────────────────
export default function Sidebar() {
  const location = useLocation();

  return (
    <aside style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: 'var(--sidebar-width)',
      height: '100vh',
      background: 'var(--bg-surface)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 100,
      padding: '0',
    }}>
      {/* Logo */}
      <div style={{
        padding: '20px 20px 16px',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
      }}>
        <div style={{
          width: 36, height: 36,
          borderRadius: 10,
          background: 'linear-gradient(135deg, var(--primary), var(--accent))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 16px var(--primary-glow)',
          flexShrink: 0,
        }}>
          <Activity size={18} color="white" strokeWidth={2.5} />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', lineHeight: 1.2 }}>
            AuditMesh
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
            v2 Dashboard
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 12px', overflowY: 'auto' }}>
        {NAV_ITEMS.map(({ to, icon: Icon, label, id }) => {
          const isActive = to === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(to);

          return (
            <NavLink
              key={to}
              to={to}
              id={id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 12px',
                borderRadius: 'var(--radius-sm)',
                marginBottom: 2,
                fontSize: 13,
                fontWeight: isActive ? 600 : 400,
                color: isActive ? 'var(--primary-light)' : 'var(--text-secondary)',
                background: isActive
                  ? 'rgba(99, 102, 241, 0.12)'
                  : 'transparent',
                border: isActive
                  ? '1px solid rgba(99, 102, 241, 0.2)'
                  : '1px solid transparent',
                textDecoration: 'none',
                transition: 'all var(--transition)',
                position: 'relative',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'var(--bg-card-hover)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'var(--text-secondary)';
                }
              }}
            >
              <Icon size={16} strokeWidth={isActive ? 2.5 : 2} />
              <span style={{ flex: 1 }}>{label}</span>
              {isActive && (
                <ChevronRight size={12} style={{ opacity: 0.6 }} />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div style={{
        padding: '12px 20px',
        borderTop: '1px solid var(--border)',
      }}>
        <div style={{
          fontSize: 11,
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%',
            background: 'var(--success)',
            boxShadow: '0 0 6px var(--success)',
          }} />
          Collector connected
        </div>
      </div>
    </aside>
  );
}
