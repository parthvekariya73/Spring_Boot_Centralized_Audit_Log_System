# AuditMesh v2 — Backend Production-Ready Overhaul Plan

## Summary

A comprehensive production-ready enhancement for the `auditmesh-collector` and `auditmesh-starter` modules covering:
1. **Kafka as Primary Transport** — remove REST ingestion path, make Kafka the only inbound
2. **Production-Grade Code Structure** — apply code-layer-generator patterns (Mapper, ResponseDTO, Constants, Statics, modules)
3. **Enhanced Database Schema** — add `user_id`, `session_id`, `correlation_id`, indexing, audit action tracking
4. **JWT + RBAC Security** — users, roles, refresh tokens, JWT authentication/authorization in the collector
5. **Bug Fixes** — stale query guards, missing `@Transactional` on mutations, NPE paths

---

## Open Questions

> [!IMPORTANT]
> **Decision: Heartbeat Transport**
> Currently heartbeats use HTTP POST to `/api/v2/instances/heartbeat`. Should heartbeats also go through Kafka (a dedicated `auditmesh-heartbeat` topic), or keep HTTP heartbeats and only Kafka audit events?
> **Recommended:** Keep heartbeat over HTTP (it is low-frequency, needs synchronous response). Only audit event batches go via Kafka.

> [!IMPORTANT]
> **Decision: Existing HTTP REST Ingestion**
> The endpoint `POST /api/v2/audit/events/batch` currently receives REST events from the starter. After Kafka becomes primary, should REST ingestion be removed entirely or kept as a fallback?
> **Recommended:** Keep REST as fallback (guarded by a flag `auditmesh.kafka.fallback-http-enabled=true`). This way existing services not yet configured for Kafka still work.

> [!WARNING]
> **Security Bootstrap**
> First-time JWT security setup needs a default admin user seeded via `data.sql`. This admin user should have a fixed temporary password that must be changed on first login. Do you want this seeded automatically, or manual via a setup endpoint?
> **Recommended:** Seed automatically via `data.sql` with `admin / Admin@12345` (bcrypt-hashed).

---

## Proposed Changes

### 1. Kafka — Primary Audit Transport

#### COLLECTOR

##### [MODIFY] `application.yml`
- Add production-ready Kafka consumer config: `concurrency: 3`, `ack-mode: MANUAL_IMMEDIATE`, dead-letter topic `auditmesh-events.DLT`
- Enable Kafka by default (`KAFKA_ENABLED: true`)

##### [MODIFY] `AuditEventKafkaConsumer.java`
- Add `Acknowledgment` manual commit after successful DB write
- Add Dead Letter Topic (DLT) routing on repeated failures
- Tune batch sizes, concurrency from config

##### [NEW] `KafkaConsumerConfig.java` (`config/kafka/`)
- Dedicated `ConcurrentKafkaListenerContainerFactory` with retry, error handler, and DLT routing

#### STARTER

##### [MODIFY] `AsyncBatchAuditPublisher.java`
- Add `KafkaAuditPublisher.java` implementing the same interface but sending to Kafka topic
- Factory pattern: `AuditPublisherFactory` selects HTTP or Kafka publisher based on `auditmesh.audit.transport`

##### [NEW] `KafkaAuditPublisher.java` (`queue/`)
- Uses `KafkaTemplate<String, String>` (autoconfigured)
- Key = `instanceId`, batches events, async fire-and-forget with logging on failure

---

### 2. Production-Grade Code Structure (Collector)

Apply the `code-layer-generator` patterns from the skills folder.

```
auditmesh-collector/src/main/java/com/auditmesh/collector/
├── common/
│   ├── constants/          ← ApiPaths, AppConstants
│   ├── enums/              ← StatusEnum, EventTypeEnum, FunctionTypeEnum
│   ├── exception/          ← ResourceNotFoundException, ApiException
│   ├── response/           ← ApiResponse<T>, Meta
│   └── util/               ← PageUtils, DateUtils, SecurityUtils
├── security/               ← NEW: JWT, RBAC
│   ├── entity/             ← UserEntity, RoleEntity, RefreshTokenEntity
│   ├── repository/         ← UserRepository, RefreshTokenRepository
│   ├── dto/                ← LoginRequest, TokenResponse, RefreshRequest
│   ├── service/            ← AuthService, TokenService, UserDetailsServiceImpl
│   ├── filter/             ← JwtAuthenticationFilter
│   ├── config/             ← SecurityConfig, JwtConfig
│   └── controller/         ← AuthController
├── modules/
│   ├── instance/           ← ApplicationController → InstanceController (renamed/restructured)
│   │   ├── entity/
│   │   ├── repository/
│   │   ├── mapper/
│   │   ├── dto/request/    ← HeartbeatRequest, RegisterInstanceRequest
│   │   ├── dto/response/   ← InstanceResponse
│   │   ├── service/        ← InstanceService + InstanceServiceImpl
│   │   └── controller/     ← InstanceController
│   ├── trace/              ← AuditTrace-related code
│   │   ├── entity/
│   │   ├── repository/
│   │   ├── mapper/
│   │   ├── dto/response/   ← TraceResponse, SpanResponse, TraceTreeResponse
│   │   ├── service/        ← TraceQueryService + TraceQueryServiceImpl
│   │   └── controller/     ← TraceController (from AuditQueryController)
│   ├── analytics/          ← Analytics code
│   │   ├── dto/response/   ← SummaryResponse, EndpointStatResponse
│   │   ├── service/        ← AnalyticsService (restructured)
│   │   └── controller/     ← AnalyticsController
│   └── import/             ← Log import batch code
│       ├── entity/
│       ├── service/        ← LogImportService
│       └── controller/     ← LogImportController
└── ingestion/              ← Kafka consumer + ingestion logic
    ├── consumer/           ← AuditEventKafkaConsumer
    ├── service/            ← IngestionService + IngestionServiceImpl
    └── config/             ← KafkaConsumerConfig
```

Key Additions:
- **`ApiResponse<T>`** wrapper for all REST endpoints (consistent envelope: `success`, `message`, `data`, `meta`, `requestId`)
- **`StatusEnum`** (1=ACTIVE, 0=OFFLINE, 9=DELETED)
- **`EventTypeEnum`** (HTTP_REQUEST, HEARTBEAT, etc.)
- **`FunctionTypeEnum`** (CONTROLLER, SERVICE, REPOSITORY, COMPONENT)
- **`ResourceNotFoundException`** with proper HTTP 404 responses
- **`PageUtils`** for pageable construction
- **Mapper classes** for entity→DTO mapping (no raw entities exposed in API responses)

---

### 3. Enhanced Database Schema

##### [MODIFY] `schema.sql`

**`application_instance` (already has soft-delete, expand):**
- Add `hostname_fqdn`, `metadata JSONB` (for arbitrary labels, JVM info, etc.)
- Consistent with existing columns

**`audit_trace` (major enhancements):**
- Add `user_id VARCHAR(100)` — authenticated user performing the request
- Add `session_id VARCHAR(100)` — browser/app session ID
- Add `correlation_id VARCHAR(100)` — cross-service request correlation
- Add `action_type VARCHAR(50)` — READ, WRITE, DELETE, LOGIN, EXPORT
- Add `resource_type VARCHAR(100)` — e.g. `/orders`, `/users`
- Add `status_code_group CHAR(1)` — generated column: `2xx`, `3xx`, `4xx`, `5xx`
- Add `is_error BOOLEAN` — generated from status_code >= 400

**`audit_span` (enhancements):**
- Add `db_query_count INT` — SQL queries executed in this span
- Add `cache_hit BOOLEAN` — whether a cache was used
- Add `error_type VARCHAR(100)` — exception class name

**`sys_auth_user` (NEW — JWT security):**
```sql
CREATE TABLE IF NOT EXISTS sys_auth_user (
  user_id      BIGSERIAL PRIMARY KEY,
  username     VARCHAR(100) NOT NULL UNIQUE,
  password     VARCHAR(255) NOT NULL,
  email        VARCHAR(200),
  full_name    VARCHAR(200),
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  is_locked    BOOLEAN NOT NULL DEFAULT FALSE,
  role_id      INT NOT NULL DEFAULT 2,        -- 1=ADMIN, 2=VIEWER, 3=OPERATOR
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ,
  last_login   TIMESTAMPTZ,
  status       INT NOT NULL DEFAULT 1         -- 1=ACTIVE, 9=DELETED
);
```

**`sys_refresh_token` (NEW — JWT refresh):**
```sql
CREATE TABLE IF NOT EXISTS sys_refresh_token (
  token_id    BIGSERIAL PRIMARY KEY,
  user_id     BIGINT NOT NULL REFERENCES sys_auth_user(user_id),
  token       VARCHAR(500) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_info VARCHAR(300)
);
```

**`sys_role` (NEW — RBAC):**
```sql
CREATE TABLE IF NOT EXISTS sys_role (
  role_id   INT PRIMARY KEY,
  role_name VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(200)
);
INSERT INTO sys_role VALUES (1, 'ADMIN', 'Full access'), (2, 'VIEWER', 'Read-only'), (3, 'OPERATOR', 'Read + instance management');
```

---

### 4. JWT + RBAC Security

#### Architecture
```
POST /api/v2/auth/login        → returns { accessToken, refreshToken, expiresIn }
POST /api/v2/auth/refresh      → exchanges refreshToken → new accessToken
POST /api/v2/auth/logout       → revokes refreshToken
GET  /api/v2/auth/me           → current user profile

Roles:
  ADMIN    → full CRUD on users, read all data, manage instances
  OPERATOR → read all data, manage instances (deregister), cannot manage users
  VIEWER   → read-only access to traces, analytics, instances
```

#### Protected Endpoints
- `GET  /api/v2/instances/**`  → VIEWER, OPERATOR, ADMIN
- `DELETE /api/v2/instances/{id}` → OPERATOR, ADMIN
- `GET /api/v2/audit/**` → VIEWER, OPERATOR, ADMIN
- `POST /api/v2/audit/events/**` → **PUBLIC** (no auth — internal service-to-service)
- `POST /api/v2/instances/heartbeat` → **PUBLIC** (no auth — internal)
- `GET /api/v2/audit/analytics/**` → VIEWER, OPERATOR, ADMIN

#### New Files
- `security/entity/UserEntity.java`
- `security/entity/RefreshTokenEntity.java`
- `security/repository/UserRepository.java`
- `security/repository/RefreshTokenRepository.java`
- `security/dto/LoginRequest.java`, `TokenResponse.java`, `RefreshTokenRequest.java`
- `security/service/AuthService.java`, `AuthServiceImpl.java`
- `security/service/JwtTokenService.java`
- `security/service/UserDetailsServiceImpl.java`
- `security/filter/JwtAuthenticationFilter.java`
- `security/config/SecurityConfig.java`
- `security/config/JwtProperties.java`
- `security/controller/AuthController.java`

#### New Dependencies (pom.xml)
- `spring-boot-starter-security`
- `jjwt-api`, `jjwt-impl`, `jjwt-jackson` (io.jsonwebtoken 0.12.x)

---

### 5. Bug Fixes & Performance

- **Missing `@Transactional`** on `markStaleInstances()` — already `@Transactional` but the query uses `@Modifying` without `clearAutomatically = true`
- **`AuditCollectorServiceImpl.processIngest()`** — `saveAll()` inside a loop can cause N+1; consolidate into single `saveAll()` call outside the map
- **Analytics queries** — add missing `GROUP BY` in certain native SQL path
- **`buildSearchSpec`** subquery is called for **every** Specification execution creating a new subquery each time; extract the deleted-instance check into a reusable `Specification<AuditTrace>` constant using `@Component`

---

## Verification Plan

### Automated Tests
```bash
# Compile check (no test run, just validate structure)
mvn compile -pl auditmesh-collector

# Unit tests
mvn test -pl auditmesh-collector

# Starter compile check
mvn compile -pl auditmesh-starter
```

### Manual Verification
1. Start Kafka (Docker: `docker run -d -p 9092:9092 apache/kafka:latest`)
2. Start collector with `KAFKA_ENABLED=true`
3. Start demo service (auditmesh-demo) with `auditmesh.audit.transport=KAFKA`
4. Verify traces appear in dashboard (Trace Explorer)
5. Login via `POST /api/v2/auth/login` → use token for protected endpoints
6. Verify VIEWER token cannot call DELETE `/api/v2/instances/{id}`

---

## Implementation Order (Phased)

| Phase | Scope | Risk |
|-------|-------|------|
| **1** | Schema enhancements (new columns, new tables) | Low |
| **2** | JWT/RBAC security layer | Medium |
| **3** | Code restructure (modules, mappers, enums, response wrappers) | High |
| **4** | Kafka consumer hardening (DLT, manual ack, retry) | Medium |
| **5** | Starter Kafka publisher + factory pattern | Medium |
| **6** | Bug fixes + performance optimizations | Low |
