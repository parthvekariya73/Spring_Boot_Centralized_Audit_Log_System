# AuditMesh v2 — Implementation Plan

## Executive Summary

After a deep analysis of all three codebases — **old-version** (audit-persist-utility-service + audit-writer-utility-jar + http-request-viewer Angular UI) and **AuditMesh v1** (auditmesh-starter + auditmesh-collector + simple HTML dashboard) — this plan defines a complete, production-grade **AuditMesh v2** that supersedes both.

---

## What Exists — Version Analysis

### Old Version (audit-persist-utility-service + audit-writer-utility-jar)
| Area | What it does | Problems |
|---|---|---|
| **Writer JAR** | AOP aspect intercepts `@AuditableClass` / `@AuditableFunction` annotated methods, writes to DB or log file directly | **Blocking** — DB writes happen synchronously on request thread; +50ms overhead |
| **Persist Service** | Reads log files via Spring Batch, parses, stores to Oracle DB | **File-based** — Must upload `.log` files manually via REST API; no real-time streaming |
| **Search** | Dynamic JPA Specification with 12 operations | Works but **no pagination-aware UI**, data sent as raw arrays |
| **Tree View** | Self-referencing parent/child HttpRequest → FunctionRequest → BusinessRequest | Complex, deeply nested, no UI for it |
| **Angular UI** | AG Grid based list, dynamic filter builder, tree detail page | **Functional but dated** — no dark mode, no glassmorphism, separate app from backend |
| **DB** | Oracle with UUID PKs, LOB columns for large content | Oracle-only, heavy, no indexes, N+1 eager loading everywhere |

### AuditMesh v1 (current)
| Area | What it does | Problems |
|---|---|---|
| **Starter** | `@Auditable` + AOP + HTTP filter, non-blocking `ArrayBlockingQueue` ring buffer, batch HTTP POST flush | Missing **request body/response body capture**; No heartbeat scheduler |
| **Collector** | JPA ingestion, JPA search with Specifications, trace tree builder | **Missing Kafka**, per-event `save()` in loop (N DB calls per batch), no rate limiting, no cleanup |
| **Dashboard** | Vanilla HTML/CSS/JS, glassmorphic, two views | Very minimal — **no pagination**, no date range filter, no real-time, no export, no dark/light toggle, only 2 nav items |
| **DB** | PostgreSQL schema, 3 tables, indexes | Missing `request_body`, `response_body`, `user_agent`, `referer`, `tags` columns; no partitioning |

---

## AuditMesh v2 — Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         AuditMesh v2 Platform                           │
│                                                                         │
│  ┌────────────────┐     ┌───────────────────────────────────────────┐  │
│  │ auditmesh-     │     │           auditmesh-collector-v2          │  │
│  │ starter-v2     │────▶│  (Spring Boot 3.x + PostgreSQL + Kafka    │  │
│  │                │     │    optional, Port 8085)                   │  │
│  │ @Auditable     │     │  ┌──────────────┐  ┌──────────────────┐  │  │
│  │ @IgnoreAudit   │     │  │ Ingestion    │  │  Search Engine   │  │  │
│  │ HTTP Filter    │     │  │ Controller   │  │  Controller      │  │  │
│  │ Async Queue    │     │  └──────────────┘  └──────────────────┘  │  │
│  └────────────────┘     └───────────────────────────────────────────┘  │
│                                          │                              │
│                                          ▼                              │
│                          ┌──────────────────────────┐                  │
│                          │  auditmesh-dashboard-v2   │                  │
│                          │  (Vite + React + TailwindCSS)               │
│                          │  Premium glassmorphic UI                    │
│                          └──────────────────────────┘                  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Module Structure (Multi-Module Maven)
```
AuditMesh/
├── pom.xml                         [MODIFY] — upgrade to Spring Boot 3.2, Java 21
├── auditmesh-starter/              [MODIFY] — major enhancements
├── auditmesh-collector/            [MODIFY] — major enhancements  
├── auditmesh-dashboard/            [DELETE old HTML] → [NEW] Vite+React app
├── auditmesh-demo/                 [MODIFY] — showcase v2 features
└── docs/                          [NEW] SQL scripts + API docs
```

---

## Decisions — Confirmed by User

| Decision | Choice |
|---|---|
| **Kafka** | ✅ Yes — Kafka as optional transport layer |
| **Database** | ✅ PostgreSQL only (JSONB, partitioning) |
| **Dashboard Framework** | ✅ React + Vite + TailwindCSS |
| **Java / Spring Boot** | ✅ Java 21 + Spring Boot 3.2.x |

---

## Proposed Changes

### Component 1: `auditmesh-starter` (Spring Boot Library)

#### [MODIFY] [pom.xml](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-starter/pom.xml)
- Upgrade to Spring Boot 3.2.x, Java 21
- Add Lombok, MapStruct
- Jakarta namespace migration

#### [MODIFY] [AuditMeshProperties.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-starter/src/main/java/com/auditmesh/starter/config/AuditMeshProperties.java)
- Add `captureRequestBody` boolean (default false, configurable)
- Add `captureResponseBody` boolean  
- Add `maxBodySizeBytes` (default 10KB cap)
- Add `excludePatterns` list (URL patterns to skip)
- Add `tags` map for custom metadata

#### [MODIFY] [AuditMeshFilter.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-starter/src/main/java/com/auditmesh/starter/filter/AuditMeshFilter.java)
- Wrap request in `ContentCachingRequestWrapper` to capture body
- Wrap response in `ContentCachingResponseWrapper` to capture response body  
- Capture `User-Agent`, `Referer`, `X-Forwarded-For` headers
- Add W3C TraceContext propagation (`traceparent` header)
- **NEW**: `HeartbeatScheduler` - `@Scheduled` sends heartbeat every 30s

#### [MODIFY] [AuditMeshAspect.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-starter/src/main/java/com/auditmesh/starter/aspect/AuditMeshAspect.java)
- Add `@AuditableClass` class-level annotation (from old version)
- Add `@NotAuditableFunction` (from old version = `@IgnoreAudit`)
- Capture `FunctionType` (SERVICE, REPOSITORY, CONTROLLER, etc.)
- Capture `BusinessRequest` markers (from old version)
- Stack depth limit to prevent runaway recursion

#### [NEW] `AuditEvent.java` — Enhanced model
- Add `requestBody`, `responseBody`, `userAgent`, `referer`
- Add `tags` (Map<String,String>) for custom labels
- Add `functionType` enum field
- Add `businessRequestType` field (from old version)

#### [NEW] `TraceContext.java` — W3C trace propagation
- Support `traceparent` / `tracestate` W3C standard headers
- Cross-service correlation ID propagation

#### [NEW] `HeartbeatScheduler.java`
- Periodic (30s) async POST to collector `/api/v2/instances/heartbeat`

#### [NEW] `AsyncBatchAuditPublisher.java` — Ring Buffer upgrade
- Replace `ArrayBlockingQueue` with **LMAX Disruptor** ring buffer (10x throughput)
- Configurable overflow strategy: DROP or SAMPLE
- Retry on collector failure (exponential backoff, 3 attempts)
- Graceful shutdown with drain before app stop

---

### Component 2: `auditmesh-collector` (Spring Boot Service)

#### [MODIFY] [pom.xml](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/pom.xml)
- Spring Boot 3.2.x, Java 21, Lombok
- Add `spring-boot-starter-actuator`, `micrometer-registry-prometheus`
- Optional: Kafka consumer (`spring-kafka`)
- Add `springdoc-openapi-starter-webmvc-ui` (Swagger UI)

#### [MODIFY] `application.yml` — Profiles: `dev`, `prod`
- PostgreSQL connection pool tuning (HikariCP: min=5, max=20)
- Hibernate batch size 500, order inserts/updates
- Actuator on separate port 9090
- CORS configuration for dashboard

#### Enhanced Database Schema (PostgreSQL)

**`audit_trace` table** — Enhanced:
```sql
ALTER TABLE audit_trace ADD COLUMN request_body TEXT;
ALTER TABLE audit_trace ADD COLUMN response_body TEXT;
ALTER TABLE audit_trace ADD COLUMN user_agent VARCHAR(500);
ALTER TABLE audit_trace ADD COLUMN referer VARCHAR(500);
ALTER TABLE audit_trace ADD COLUMN tags JSONB;
ALTER TABLE audit_trace ADD COLUMN error_count INT DEFAULT 0;
-- Partitioning by created_at month for performance
```

**`audit_span` table** — Enhanced:
```sql
ALTER TABLE audit_span ADD COLUMN function_type VARCHAR(50);
ALTER TABLE audit_span ADD COLUMN business_request_type VARCHAR(100);
ALTER TABLE audit_span ADD COLUMN package_path VARCHAR(500);
ALTER TABLE audit_span ADD COLUMN return_type VARCHAR(255);
```

**NEW `application_instance` table** — v1 enhancement:
```sql
ALTER TABLE application_instance ADD COLUMN version VARCHAR(100);
ALTER TABLE application_instance ADD COLUMN hostname VARCHAR(255);
ALTER TABLE application_instance ADD COLUMN ip_address VARCHAR(50);
ALTER TABLE application_instance ADD COLUMN tags JSONB;
ALTER TABLE application_instance ADD COLUMN request_count BIGINT DEFAULT 0;
ALTER TABLE application_instance ADD COLUMN error_count BIGINT DEFAULT 0;
ALTER TABLE application_instance ADD COLUMN avg_response_ms DOUBLE PRECISION;
```

**NEW `audit_log_import` table** (from old-version batch import feature):
```sql
CREATE TABLE audit_log_import (
    id UUID PRIMARY KEY,
    application_name VARCHAR(200),
    application_version VARCHAR(200),
    file_name VARCHAR(500),
    file_size BIGINT,
    status VARCHAR(50),  -- PENDING, PROCESSING, COMPLETED, FAILED
    records_processed INT,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);
```

#### [NEW] Controllers (v2 API prefix: `/api/v2/audit`)

**`AuditIngestionController`** — `/api/v2/audit/events/batch`
- Batch ingest with bulk insert (single `saveAll()` not N saves)
- Rate limiting via bucket4j

**`AuditQueryController`** — Advanced search:
- `POST /api/v2/audit/search` — multi-criteria search with pagination, sort
- `GET /api/v2/audit/trace/{traceId}` — full waterfall tree
- `GET /api/v2/audit/analytics/summary` — **NEW**: dashboard summary stats
- `GET /api/v2/audit/analytics/error-rate` — **NEW**: error rate over time
- `GET /api/v2/audit/analytics/top-endpoints` — **NEW**: slowest/most-called endpoints
- `GET /api/v2/audit/analytics/response-time-histogram` — **NEW**: latency distribution
- `DELETE /api/v2/audit/cleanup` — delete by app/date range (from old version)

**`ApplicationController`** — (from old version):
- `GET /api/v2/instances` — list instances with stats
- `POST /api/v2/instances/heartbeat` — update heartbeat
- `DELETE /api/v2/instances/{instanceId}` — deregister

**`LogImportController`** — (from old version's batch import):
- `POST /api/v2/import` — multipart file import
- `GET /api/v2/import/status/{jobId}` — async job status

#### [NEW] `AuditCollectorServiceImpl.java` — Performance fixes
- Replace N `save()` calls with `saveAll()` + `batchFlush`
- Add `@Transactional(isolation = READ_COMMITTED)`
- Deduplication: skip if `span_id` already exists

#### [NEW] `AnalyticsService.java`
- Summary: total requests, error rate, avg response time, active instances
- Time-series: hourly/daily bucketed error counts, response times
- Top-N: slowest endpoints, most-errored services
- All queries use PostgreSQL native aggregate functions (not JPA in-memory)

#### [NEW] `LogImportBatchService.java` (from old version)
- Spring Batch job for parsing and importing log files
- Chunk size 500, parallel steps
- Support old-version log format AND new JSON format

---

### Component 3: `auditmesh-dashboard` (React + Vite + TailwindCSS)

> [!IMPORTANT]
> This is a **complete rewrite** from the current vanilla HTML/JS. The old Angular UI features are merged in.

**Pages / Views:**
1. **Dashboard Overview** — Animated KPI cards (total requests, error rate, avg latency, active instances)
2. **Trace Explorer** — AG-Grid like paginated table with multi-column filter builder (from old Angular UI)
3. **Trace Waterfall** — Full-screen modal with hierarchical span tree, color-coded by type
4. **Services & Instances** — Card grid with real-time heartbeat status
5. **Analytics** — Charts: response time histogram, error rate timeline, top endpoints
6. **Log Import** — Drag & drop file upload, batch job progress (from old version)
7. **Settings** — Collector URL config, theme toggle

**UI Features:**
- Dark mode glassmorphism (default) + Light mode toggle
- Sidebar navigation with active state animations
- Real-time auto-refresh every 30s (configurable)
- Export to CSV / JSON
- Date range picker
- Multi-criteria filter builder (from old Angular version)
- Responsive mobile layout
- Syntax-highlighted JSON viewer for request/response bodies
- Color-coded HTTP method badges, status code badges
- Performance: virtual scrolling for large datasets

---

### Component 4: `docs/` — Scripts & Documentation

#### [NEW] `docs/scripts/V2__schema_postgresql.sql`
Complete PostgreSQL DDL for v2 with:
- All 5 tables with enhanced columns
- 15+ performance indexes
- Composite indexes for common query patterns
- JSONB indexes for tags queries
- Partitioning DDL for `audit_trace` (monthly)

#### [NEW] `docs/scripts/V2__schema_mysql.sql`
MySQL equivalent DDL (compatibility)

#### [NEW] `docs/MIGRATION.md`
Guide for migrating from v1 to v2.

---

## Performance Improvements Over v1

| Metric | v1 | v2 |
|---|---|---|
| Starter overhead per request | ~1ms (queue offer) | <0.5ms (Disruptor ring buffer) |
| Batch insert throughput | 1 DB call per span | 1 `saveAll()` per batch (500x fewer DB round trips) |
| Search latency | JPA Spec, full table scan | Indexed + composite indexes, native queries for analytics |
| Dashboard load | Full page fetch, no pagination | Virtualized, paginated, lazy |
| Ingestion path | Per-event trace `save()` then span `save()` | Bulk upsert per batch |

---

## Verification Plan

### Automated Tests
```bash
mvn test -pl auditmesh-starter        # Unit tests for filter, aspect, publisher
mvn test -pl auditmesh-collector       # Integration tests with H2 in-memory DB
```

### Manual Verification
1. Start `auditmesh-collector` on port 8085
2. Start `auditmesh-demo` microservice (pre-wired with starter)
3. Send test HTTP requests to demo service
4. Verify traces appear in dashboard within 1-2 seconds
5. Test all filter combinations in Trace Explorer
6. Test log file import with old-version format
7. Validate analytics charts are populated
