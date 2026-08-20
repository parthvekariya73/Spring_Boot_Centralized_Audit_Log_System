import { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import DashboardOverview from './pages/DashboardOverview';
import TraceExplorer from './pages/TraceExplorer';
import TraceDetailPage from './pages/TraceDetailPage';
import InstancesPage from './pages/InstancesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import LogImportPage from './pages/LogImportPage';
import SettingsPage from './pages/SettingsPage';
import { Activity } from 'lucide-react';
import './index.css';

export type Theme = 'midnight' | 'light';

// ─── Apply theme to <html> so body + all CSS vars cascade correctly ────────────
function applyTheme(t: Theme) {
  document.documentElement.setAttribute('data-theme', t);
}

// ─── Authenticated Layout & Routing ───────────────────────────────────────────
function AppContent() {
  const { isAuthenticated, isLoading } = useAuth();
  const [theme, setTheme] = useState<Theme>(() => {
    const raw = localStorage.getItem('auditmesh_theme');
    const saved: Theme = raw === 'midnight' || raw === 'light' ? raw : 'light';
    applyTheme(saved);
    return saved;
  });
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const changeTheme = useCallback((next: Theme) => {
    setTheme(next);
    localStorage.setItem('auditmesh_theme', next);
    applyTheme(next);
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setRefreshKey((k) => k + 1);
    setTimeout(() => setIsRefreshing(false), 800);
  }, []);

  // Loading Screen
  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        width: '100vw',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-base)',
        gap: '16px',
      }}>
        <div style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          background: 'linear-gradient(135deg, var(--primary), var(--accent))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 20px var(--primary-glow)',
          animation: 'pulse 1.5s ease-in-out infinite',
        }}>
          <Activity size={24} color="white" />
        </div>
        <div style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 500 }}>
          Initializing AuditMesh Session...
        </div>
      </div>
    );
  }

  // If not logged in, show Login page
  if (!isAuthenticated) {
    return <LoginPage />;
  }

  // Authenticated full dashboard layout
  return (
    <div className="app-layout">
      <Sidebar />

      <div className="main-content">
        <TopBar
          theme={theme}
          onThemeChange={changeTheme}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
        />

        <Routes>
          <Route path="/"                   element={<DashboardOverview refreshKey={refreshKey} />} />
          <Route path="/traces"             element={<TraceExplorer     refreshKey={refreshKey} />} />
          <Route path="/traces/:traceId"    element={<TraceDetailPage />} />
          <Route path="/waterfall"          element={<TraceDetailPage />} />
          <Route path="/waterfall/:traceId" element={<TraceDetailPage />} />
          <Route path="/instances"          element={<InstancesPage     refreshKey={refreshKey} />} />
          <Route path="/analytics"          element={<AnalyticsPage     refreshKey={refreshKey} />} />
          <Route path="/import"             element={<LogImportPage     refreshKey={refreshKey} />} />
          <Route path="/settings"           element={<SettingsPage theme={theme} onThemeChange={changeTheme} />} />
        </Routes>
      </div>
    </div>
  );
}

// ─── Root App Component ────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      {/* Ambient background mesh */}
      <div className="bg-mesh" />
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}
