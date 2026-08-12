import { useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import DashboardOverview from './pages/DashboardOverview';
import TraceExplorer from './pages/TraceExplorer';
import TraceWaterfallModal from './pages/TraceWaterfallModal';
import InstancesPage from './pages/InstancesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import LogImportPage from './pages/LogImportPage';
import SettingsPage from './pages/SettingsPage';
import './index.css';

// ─── Waterfall standalone route ────────────────────────────────────────────────
function WaterfallPage() {
  const params = new URLSearchParams(window.location.search);
  const traceId = params.get('traceId') ?? '';
  if (!traceId) return (
    <div className="page-container">
      <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
        <div style={{ color: 'var(--text-muted)' }}>No trace ID provided. Use ?traceId=...</div>
      </div>
    </div>
  );
  return (
    <div className="page-container">
      <TraceWaterfallModal traceId={traceId} onClose={() => window.history.back()} />
    </div>
  );
}

// ─── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [theme, setTheme]       = useState<'dark' | 'light'>(() =>
    (localStorage.getItem('auditmesh_theme') as 'dark' | 'light') ?? 'dark'
  );
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('auditmesh_theme', next);
  };

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setRefreshKey(k => k + 1);
    setTimeout(() => setIsRefreshing(false), 800);
  }, []);

  return (
    <div data-theme={theme}>
      {/* Global background mesh */}
      <div className="bg-mesh" />

      <BrowserRouter>
        <div className="app-layout">
          <Sidebar />

          <div className="main-content">
            <TopBar
              theme={theme}
              onThemeToggle={toggleTheme}
              onRefresh={handleRefresh}
              isRefreshing={isRefreshing}
            />

            <Routes>
              <Route path="/"          element={<DashboardOverview refreshKey={refreshKey} />} />
              <Route path="/traces"    element={<TraceExplorer     refreshKey={refreshKey} />} />
              <Route path="/waterfall" element={<WaterfallPage />} />
              <Route path="/instances" element={<InstancesPage     refreshKey={refreshKey} />} />
              <Route path="/analytics" element={<AnalyticsPage     refreshKey={refreshKey} />} />
              <Route path="/import"    element={<LogImportPage     refreshKey={refreshKey} />} />
              <Route path="/settings"  element={<SettingsPage theme={theme} onThemeToggle={toggleTheme} />} />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </div>
  );
}
