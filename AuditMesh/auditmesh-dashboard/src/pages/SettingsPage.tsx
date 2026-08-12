import { useState } from 'react';
import { Save, ExternalLink, RefreshCw, CheckCircle } from 'lucide-react';

export default function SettingsPage({
  theme, onThemeToggle,
}: {
  theme: 'dark' | 'light';
  onThemeToggle: () => void;
}) {
  const [collectorUrl, setCollectorUrl] = useState(
    () => localStorage.getItem('auditmesh_collector_url') || 'http://localhost:8085'
  );
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const save = () => {
    const url = collectorUrl.replace(/\/$/, '');
    localStorage.setItem('auditmesh_collector_url', url);
    setCollectorUrl(url);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const url = collectorUrl.replace(/\/$/, '');
      const res = await fetch(`${url}/api/v2/audit/analytics/summary`, {
        method: 'GET', signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        setTestResult({ ok: true, msg: 'Collector is reachable ✓' });
      } else {
        setTestResult({ ok: false, msg: `HTTP ${res.status} — check CORS / endpoint` });
      }
    } catch (e: any) {
      setTestResult({ ok: false, msg: `Connection failed: ${e.message}` });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">Settings</div>
          <div className="page-subtitle">Collector configuration and dashboard preferences</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, maxWidth: 900 }}>
        {/* Collector URL */}
        <div className="glass-card" style={{ padding: 24, gridColumn: '1 / -1' }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            Collector URL
          </h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
            The base URL of the <code style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>auditmesh-collector</code> service.
            Default port is <strong>8085</strong>.
          </p>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            <input
              id="input-collector-url"
              className="form-input"
              style={{ maxWidth: 420 }}
              value={collectorUrl}
              onChange={e => setCollectorUrl(e.target.value)}
              placeholder="http://localhost:8085"
            />
            <button id="btn-test-connection" className="btn btn-ghost" onClick={testConnection} disabled={testing}>
              {testing ? <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <ExternalLink size={14} />}
              Test
            </button>
            <button id="btn-save-settings" className="btn btn-primary" onClick={save}>
              {saved ? <CheckCircle size={14} /> : <Save size={14} />}
              {saved ? 'Saved!' : 'Save'}
            </button>
          </div>
          {testResult && (
            <div style={{
              marginTop: 12, padding: '8px 14px',
              borderRadius: 'var(--radius-sm)',
              background: testResult.ok ? 'var(--success-bg)' : 'var(--danger-bg)',
              color: testResult.ok ? 'var(--success)' : 'var(--danger)',
              fontSize: 13, fontWeight: 500,
            }}>
              {testResult.msg}
            </div>
          )}
        </div>

        {/* Appearance */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            Appearance
          </h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
            Toggle between dark glassmorphism and light mode.
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            {(['dark', 'light'] as const).map(t => (
              <button
                key={t}
                id={`btn-theme-${t}`}
                className={`btn btn-sm ${theme === t ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => theme !== t && onThemeToggle()}
              >
                {t === 'dark' ? '🌙 Dark' : '☀️ Light'}
              </button>
            ))}
          </div>
        </div>

        {/* API Info */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            API Documentation
          </h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
            Interactive Swagger UI is available at the collector endpoint.
          </p>
          <a
            id="link-swagger-ui"
            href={`${collectorUrl}/swagger-ui/index.html`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost"
            style={{ fontSize: 13 }}
          >
            <ExternalLink size={13} />
            Open Swagger UI
          </a>
        </div>

        {/* About */}
        <div className="glass-card" style={{ padding: 24, gridColumn: '1 / -1' }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12 }}>
            About AuditMesh v2
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            {[
              ['Dashboard', 'React + Vite + TailwindCSS v4'],
              ['Collector', 'Spring Boot 3.2 + Java 21'],
              ['Starter', 'Spring Boot Auto-Configure Library'],
              ['Database', 'PostgreSQL + JSONB'],
              ['Transport', 'HTTP + Kafka (optional)'],
              ['Charts', 'Recharts 3'],
            ].map(([k, v]) => (
              <div key={k} style={{
                background: 'var(--bg-card)', borderRadius: 8,
                padding: '10px 14px', border: '1px solid var(--border)',
              }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>{k}</div>
                <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
