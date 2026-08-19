import type { Theme } from '../App';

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
  theme, onThemeChange,
}: {
  theme: Theme;
  onThemeChange: (t: Theme) => void;
}) {
  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">Settings</div>
          <div className="page-subtitle">Personalize dashboard appearance and theme preferences</div>
        </div>
      </div>

      <div style={{ maxWidth: 960 }}>
        {/* Theme selection — 3 cards spanning full width */}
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
