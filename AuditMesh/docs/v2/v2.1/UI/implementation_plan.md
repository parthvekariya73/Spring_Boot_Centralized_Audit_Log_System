# AuditMesh v2 Dashboard — Frontend Security & Feature Enhancement Plan

## Summary
Align the React TypeScript dashboard (`auditmesh-dashboard`) with the new backend capabilities:
1. **Authentication & RBAC Security**: Full JWT flow (`/api/v2/auth/login`, `/refresh`, `/logout`, `/me`), Axios bearer interceptor with automatic token refresh on 401, Login page, and role-based UI guards (`ADMIN`, `OPERATOR`, `VIEWER`).
2. **Trace Explorer & Waterfall Upgrades**: Support new audit tracking fields (`userId`, `sessionId`, `correlationId`, `actionType`, `resourceType`, `isError`, `dbQueryCount`, `cacheHit`, `errorType`) in filters, table columns, and waterfall detail modal.
3. **Services & Instances Management**: Enhanced status indicators (`ACTIVE`, `OFFLINE`, `DELETED`), soft-delete controls guarded by `OPERATOR`/`ADMIN` role.
4. **TopBar & User Profile**: User avatar, role badge, quick logout, and account details in Settings.
5. **Visual Polish**: Ultra-clean glassmorphic aesthetics, micro-animations, and responsive layout.

---

## User Review Required

> [!IMPORTANT]
> **Authentication Flow**:
> - When a user visits the dashboard without a valid JWT token, should it display a full-screen modern glassmorphic Login Page (with pre-fill quick buttons for `admin / Admin@12345`), or allow guest read-only view?
> - **Recommended**: Show modern Login Page by default with token persistence in `localStorage`. If the user is logged in, their role (`ADMIN`, `OPERATOR`, `VIEWER`) determines available actions.

---

## Proposed Changes

### 1. Security & Authentication Layer (`src/context`, `src/pages/auth`)

#### [NEW] `src/context/AuthContext.tsx`
- Manages `user`, `role`, `accessToken`, `refreshToken`, `login()`, `logout()`, `isAuthenticated`, `hasRole(role)`.
- Persists tokens in `localStorage`.
- Initializes session via `/api/v2/auth/me` on startup.

#### [NEW] `src/pages/LoginPage.tsx`
- Modern, glassmorphic login interface matching midnight/light themes.
- Form validation, loading state, error alert banners, and quick-fill helper for default admin credentials.

#### [MODIFY] `src/api.ts`
- Add auth API methods (`login`, `refresh`, `logout`, `getMe`).
- Axios request interceptor: dynamically injects `Authorization: Bearer <token>`.
- Axios response interceptor: intercepts `401 Unauthorized`, uses `refreshToken` to call `/api/v2/auth/refresh`, updates token, and replays failed requests seamlessly.
- Update interfaces with new backend fields (`userId`, `sessionId`, `correlationId`, `actionType`, `resourceType`, `isError`, `dbQueryCount`, `cacheHit`, `errorType`).

---

### 2. UI Components & Navigation

#### [MODIFY] `src/components/TopBar.tsx`
- Add user profile widget on the right: user avatar, username, role pill (`ADMIN` purple, `OPERATOR` blue, `VIEWER` gray).
- Dropdown menu with role description, user details, and Logout button.

#### [MODIFY] `src/components/Sidebar.tsx`
- Add role indicator and user info footer.

#### [MODIFY] `src/App.tsx`
- Wrap app with `<AuthProvider>`.
- Render `LoginPage` if unauthenticated, otherwise render dashboard routes.

---

### 3. Trace Explorer & Waterfall Inspector

#### [MODIFY] `src/pages/TraceExplorer.tsx`
- Add filter controls for:
  - **User ID** (text input)
  - **Action Type** (dropdown: `ALL`, `READ`, `WRITE`, `DELETE`, `LOGIN`, `EXPORT`, `ADMIN`)
  - **Correlation ID** (text input)
  - **Error Only** (toggle button)
- Add table columns/badges for User ID, Action Type, and Error status.

#### [MODIFY] `src/pages/TraceWaterfallModal.tsx` & `src/pages/TraceDetailPage.tsx`
- Display user context panel: User ID, Session ID, Correlation ID, Action Type, Resource Type.
- Display span enrichment chips: DB Query Count (`X queries`), Cache Hit (`Cache HIT` / `MISS`), Error Type.

---

### 4. Instances Page

#### [MODIFY] `src/pages/InstancesPage.tsx`
- Add status code badges (`1=ACTIVE`, `0=OFFLINE`, `9=DELETED`).
- Disable / hide deregister action for `VIEWER` role with clear tooltip explaining permission requirements.

---

### 5. Settings Page

#### [MODIFY] `src/pages/SettingsPage.tsx`
- Add User & Permissions card displaying current user identity, role, permissions summary, and session details.

---

## Verification Plan

### Automated / Build Tests
- `npm run build` in `auditmesh-dashboard` to ensure full TypeScript type checking and Vite bundle compilation.

### Manual Verification
- Test Login with `admin / Admin@12345`.
- Verify JWT Bearer token is sent on API requests.
- Verify User and Role badge in TopBar.
- Test Trace Explorer filters with new User ID and Action Type fields.
- Test Waterfall detail modal with user context and span diagnostics.
- Test Logout and token cleanup.
