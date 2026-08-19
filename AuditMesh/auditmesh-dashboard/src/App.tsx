import { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import DashboardOverview from './pages/DashboardOverview';
import TraceExplorer from './pages/TraceExplorer';
import TraceDetailPage from './pages/TraceDetailPage';
import InstancesPage from './pages/InstancesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import LogImportPage from './pages/LogImportPage';
import SettingsPage from './pages/SettingsPage';
import './index.css';

export type Theme = 'midnight' | 'light';

// ─── Apply theme to <html> so body + all CSS vars cascade correctly ────────────
function applyTheme(t: Theme) {
  document.documentElement.setAttribute('data-theme', t);
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    const raw = localStorage.getItem('auditmesh_theme');
    const saved: Theme = raw === 'midnight' || raw === 'light' ? raw : 'light';
    applyTheme(saved);   // apply immediately on first render
    return saved;
  });
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Keep <html data-theme> in sync whenever theme changes
  useEffect(() => { applyTheme(theme); }, [theme]);

  const changeTheme = useCallback((next: Theme) => {
    setTheme(next);
    localStorage.setItem('auditmesh_theme', next);
    applyTheme(next);
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setRefreshKey(k => k + 1);
    setTimeout(() => setIsRefreshing(false), 800);
  }, []);

  return (
    <BrowserRouter>
      {/* Background mesh (inherits theme from <html>) */}
      <div className="bg-mesh" />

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
    </BrowserRouter>
  );
}
