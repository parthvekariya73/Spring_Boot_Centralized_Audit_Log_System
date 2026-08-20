import { useAuth } from '../context/AuthContext';
import type { Theme } from '../App';
import { Shield, LogOut, CheckCircle2, Lock } from 'lucide-react';

const THEME_CARDS: {
  id: Theme;
  name: string;
  desc: string;
  gradient: string;
  accent: string;
  emoji: string;
}[] = [
  {
    id: 'midnight',
    name: 'Midnight',
    desc: 'Deep space violet & cyan glassmorphism — sleek dark experience.',
    gradient: 'linear-gradient(135deg, #080a14 40%, #7c3aed)',
    accent: '#7c3aed',
    emoji: '🌌',
  },
  {
    id: 'light',
    name: 'Light',
    desc: 'Clean light glassmorphism with violet accents — crisp & bright.',
    gradient: 'linear-gradient(135deg, #e8eaf4 40%, #6d28d9)',
    accent: '#6d28d9',
    emoji: '☀️',
  },
];

export default function SettingsPage({
  theme,
  onThemeChange,
}: {
  theme: Theme;
  onThemeChange: (t: Theme) => void;
}) {
  const { user, logout } = useAuth();

  const roleColor = user?.role === 'ADMIN'
    ? 'var(--primary)'
    : user?.role === 'OPERATOR'
    ? '#06b6d4'
    : 'var(--text-muted)';

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">Settings &amp; Security</div>
          <div className="page-subtitle">Personalize dashboard appearance, view active RBAC permissions, and manage account session</div>
        </div>
      </div>

      <div style={{ maxWidth: 960, display: 'flex', flexDirection: 'column', gap: 24 }}>

        {/* ─── 1. Account & Security Profile ─── */}
        <div className="glass-card" style={{ padding: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--primary), var(--accent))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: 18,
                fontWeight: 700,
                boxShadow: '0 0 16px var(--primary-glow)',
              }}>
                {user?.username ? user.username.charAt(0).toUpperCase() : 'U'}
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: 0, fontFamily: "'Outfit','Inter',sans-serif" }}>
                    {user?.username || 'Authenticated User'}
                  </h2>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 12,
                    background: `${roleColor}22`,
                    color: roleColor,
                    border: `1px solid ${roleColor}44`,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}>
                    ROLE_{user?.role || 'VIEWER'}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  Active AuditMesh v2 Session • Stateless JWT with Token Rotation
                </div>
              </div>
            </div>

            <button
              onClick={logout}
              className="btn btn-ghost btn-sm"
              style={{
                color: '#ef4444',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                gap: 6,
                padding: '6px 14px',
                fontWeight: 600,
              }}
            >
              <LogOut size={13} />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Permissions Matrix */}
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            padding: '16px 20px',
            marginTop: 14,
          }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Shield size={13} color="var(--primary-light)" />
              <span>Assigned Capabilities &amp; RBAC Access Matrix</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-primary)' }}>
                <CheckCircle2 size={14} color="var(--success)" />
                <span>View Traces &amp; Call Trees</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-primary)' }}>
                <CheckCircle2 size={14} color="var(--success)" />
                <span>View Analytics &amp; Hourly Metrics</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-primary)' }}>
                <CheckCircle2 size={14} color="var(--success)" />
                <span>Search by User ID &amp; Correlation ID</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: user?.role === 'ADMIN' || user?.role === 'OPERATOR' ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {user?.role === 'ADMIN' || user?.role === 'OPERATOR' ? (
                  <CheckCircle2 size={14} color="var(--success)" />
                ) : (
                  <Lock size={14} color="var(--text-muted)" />
                )}
                <span>Deregister / Soft-Delete Instances</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: user?.role === 'ADMIN' ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {user?.role === 'ADMIN' ? (
                  <CheckCircle2 size={14} color="var(--success)" />
                ) : (
                  <Lock size={14} color="var(--text-muted)" />
                )}
                <span>User Management &amp; Security Administration</span>
              </div>
            </div>
          </div>
        </div>

        {/* ─── 2. Theme Selection ─── */}
        <div className="glass-card" style={{ padding: 28 }}>
          <h2 className="section-title" style={{ marginBottom: 4 }}>Theme Customization</h2>
          <p className="section-sub" style={{ marginBottom: 20 }}>
            Choose your preferred color theme. Your selection is automatically applied across the dashboard.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            {THEME_CARDS.map(t => {
              const isActive = theme === t.id;
              return (
                <button
                  key={t.id}
                  id={`btn-theme-card-${t.id}`}
                  onClick={() => onThemeChange(t.id)}
                  style={{
                    background: 'var(--bg-card)',
                    border: `2px solid ${isActive ? t.accent : 'var(--border)'}`,
                    borderRadius: 'var(--radius-md)',
                    padding: '18px 16px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all var(--transition)',
                    outline: 'none',
                    boxShadow: isActive ? `0 0 16px ${t.accent}30` : 'none',
                    transform: isActive ? 'scale(1.02)' : 'scale(1)',
                  }}
                  onMouseEnter={e => {
                    if (!isActive) (e.currentTarget as HTMLButtonElement).style.borderColor = t.accent + '80';
                  }}
                  onMouseLeave={e => {
                    if (!isActive) (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
                  }}
                >
                  {/* Preview swatch */}
                  <div style={{
                    width: '100%', height: 56,
                    borderRadius: 8,
                    background: t.gradient,
                    marginBottom: 14,
                    border: '1px solid rgba(255,255,255,0.08)',
                    position: 'relative',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      position: 'absolute', right: 8, top: 8,
                      width: 12, height: 12,
                      borderRadius: '50%',
                      background: t.accent,
                      boxShadow: `0 0 8px ${t.accent}`,
                    }} />
                  </div>
                  <div style={{ fontFamily: "'Outfit','Inter',sans-serif", fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>{t.emoji}</span>
                    <span>{t.name}</span>
                    {isActive && (
                      <span style={{
                        fontSize: 9, fontWeight: 700, letterSpacing: '0.08em',
                        background: t.accent, color: 'white',
                        padding: '1px 6px', borderRadius: 20, textTransform: 'uppercase',
                        marginLeft: 'auto',
                      }}>Active</span>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>{t.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
