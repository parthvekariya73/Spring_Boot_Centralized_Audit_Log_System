-- ─────────────────────────────────────────────────────────────────────────────
-- AuditMesh v2 — MySQL Seed Data
-- ─────────────────────────────────────────────────────────────────────────────

-- ── RBAC Roles ─────────────────────────────────────────────────────────────────
INSERT IGNORE INTO sys_role (role_id, role_name, description)
VALUES
    (1, 'ADMIN',    'Full access — user management, all data, all operations'),
    (2, 'VIEWER',   'Read-only access to traces, analytics, and instances'),
    (3, 'OPERATOR', 'Read all data and manage instances — cannot manage users');

-- ── Default Admin User ─────────────────────────────────────────────────────────
-- Password: Admin@12345 (bcrypt hash, 10 rounds)
INSERT INTO sys_auth_user (username, password, email, full_name, role_id, is_active, is_locked, status, created_at)
VALUES (
    'admin',
    '$2a$10$2etYldR8kyS3mXxCJr/zBOuzLU90zYFiUZ8oUnKjDInO4LPb51B/W',
    'admin@auditmesh.io',
    'AuditMesh Administrator',
    1,
    TRUE,
    FALSE,
    1,
    NOW()
)
ON DUPLICATE KEY UPDATE password = VALUES(password);
