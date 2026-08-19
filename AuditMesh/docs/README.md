# AuditMesh — Documentation Index

Welcome to the **AuditMesh** documentation hub. Use this index to navigate to the right guide.

---

## 📁 Structure

```
docs/
├── README.md                    ← You are here
├── v2/
│   ├── getting-started.md       ← Full setup, run & testing guide for v2
│   ├── architecture.md          ← Ingestion pipeline, DB schema, design principles
│   └── integration-guide.md    ← How to integrate any microservice with the starter
├── v1/
│   └── RELEASE_NOTES_V1.md     ← v1 release notes & changelog
└── scripts/
    ├── V2__schema_postgresql.sql
    └── V2__schema_mysql.sql
```

---

## 🚀 v2 Guides

| Guide | Description |
|---|---|
| [Getting Started](v2/getting-started.md) | Step-by-step: build, database setup, start all services, test with demo app |
| [Architecture](v2/architecture.md) | Technical deep-dive: ingestion pipeline, ring buffer, DB schema design |
| [Integration Guide](v2/integration-guide.md) | Add `auditmesh-starter` to any Spring Boot 3.2+ microservice |

---

## 🗃️ Database Scripts

| Script | Database |
|---|---|
| [V2__schema_postgresql.sql](scripts/V2__schema_postgresql.sql) | PostgreSQL 14+ — tables, indexes, analytics views, cleanup function |
| [V2__schema_mysql.sql](scripts/V2__schema_mysql.sql) | MySQL 8.0+ — equivalent schema |

---

## 📋 Version History

| Version | Notes |
|---|---|
| v2.0 | Multi-annotation model, React dashboard, analytics engine, bulk import, heartbeat |
| [v1 Release Notes](v1/RELEASE_NOTES_V1.md) | v1 baseline features |
