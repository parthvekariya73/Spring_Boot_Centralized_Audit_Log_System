# AuditMesh v2 Dashboard Upgrade — Task List

## Frontend Tasks
- [x] Update `src/api.ts` — Auth API, JWT interceptors with auto-refresh, new DTO fields
- [x] Create `src/context/AuthContext.tsx` — Auth state management, role checking
- [x] Create `src/pages/LoginPage.tsx` — Glassmorphism login UI with quick-fill
- [x] Update `src/components/TopBar.tsx` — User profile pill, role badge, logout dropdown
- [x] Update `src/components/Sidebar.tsx` — User role footer
- [x] Update `src/App.tsx` — AuthProvider integration & protected route routing
- [x] Update `src/pages/TraceExplorer.tsx` — User ID, actionType, correlationId, isError filters & table columns
- [x] Update `src/pages/TraceDetailPage.tsx` — User context & span diagnostics (queries, cache, error type)
- [x] Update `src/pages/InstancesPage.tsx` — Status code badges & role-guarded deregistration
- [x] Update `src/pages/SettingsPage.tsx` — Account & RBAC permissions overview
