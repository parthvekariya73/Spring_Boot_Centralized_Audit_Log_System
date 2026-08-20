-- ─────────────────────────────────────────────────────────────────────────────
-- AuditMesh v2 — Seed Data
-- ─────────────────────────────────────────────────────────────────────────────

-- ── RBAC Roles ─────────────────────────────────────────────────────────────────
INSERT INTO sys_role (role_id, role_name, description)
VALUES
    (1, 'ADMIN',    'Full access — user management, all data, all operations'),
    (2, 'VIEWER',   'Read-only access to traces, analytics, and instances'),
    (3, 'OPERATOR', 'Read all data and manage instances — cannot manage users')
ON CONFLICT (role_id) DO NOTHING;

-- ── Default Admin User ─────────────────────────────────────────────────────────
-- Password: Admin@12345 (bcrypt hash, 10 rounds)
-- IMPORTANT: Change this password immediately after first login!
INSERT INTO sys_auth_user (username, password, email, full_name, role_id, is_active, status)
VALUES (
    'admin',
    '$2a$10$2etYldR8kyS3mXxCJr/zBOuzLU90zYFiUZ8oUnKjDInO4LPb51B/W',
    'admin@auditmesh.io',
    'AuditMesh Administrator',
    1,
    TRUE,
    1
)
ON CONFLICT (username) DO UPDATE SET password = EXCLUDED.password;

