# AuditMesh v2 Backend Overhaul Walkthrough

## Summary of Changes

A complete, production-grade overhaul of the **AuditMesh v2 Collector** and **AuditMesh Starter** library was performed, implementing high-throughput Kafka ingestion, full JWT & RBAC security, clean layered architecture based on the company's code standards, database schema upgrades, and performance optimizations.

---

## 1. Kafka Ingestion & Publisher Layer

### Starter: High-Throughput Non-Blocking Kafka Publisher
- **`AuditPublisher` interface**: Unified contract for audit publishers.
- **`KafkaAuditPublisher`** ([KafkaAuditPublisher.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-starter/src/main/java/com/auditmesh/starter/queue/KafkaAuditPublisher.java)):
  - Backed by an in-memory `ArrayBlockingQueue` ring buffer to guarantee non-blocking execution on business threads.
  - Micro-batching with `linger.ms=10`, `batch.size=64KB`, and `compression.type=lz4`.
  - Configured with `acks=1` and max 3 retries for optimal speed and reliability.
- **`AuditMeshAutoConfiguration`** ([AuditMeshAutoConfiguration.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-starter/src/main/java/com/auditmesh/starter/config/AuditMeshAutoConfiguration.java)):
  - Dynamically activates `KafkaAuditPublisher` when `auditmesh.audit.transport=KAFKA` or `AsyncBatchAuditPublisher` when `HTTP`.

### Collector: Resilient Kafka Consumer
- **`KafkaConsumerConfig`** ([KafkaConsumerConfig.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/kafka/KafkaConsumerConfig.java)):
  - Concurrency = 3 worker threads.
  - Manual immediate acknowledgment (`AckMode.MANUAL_IMMEDIATE`).
  - Batch listener draining up to 500 records per poll.
  - `DefaultErrorHandler` with 3 retries @ 2s intervals and routing to Dead Letter Topic (`auditmesh-events.DLT`).
- **`AuditEventKafkaConsumer`** ([AuditEventKafkaConsumer.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/kafka/AuditEventKafkaConsumer.java)):
  - Commits offsets only after a successful database transaction.

---

## 2. JWT + RBAC Security

Implemented stateless JWT security with refresh token rotation and role-based access control:

- **Roles**:
  - `ADMIN` (1): Full CRUD, user management, deregistration, cleanup.
  - `OPERATOR` (3): Read all data, manage/deregister instances.
  - `VIEWER` (2): Read-only access to traces, analytics, and instance lists.
- **Key Files**:
  - **`SecurityConfig`** ([SecurityConfig.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/security/config/SecurityConfig.java)): Whitelists internal ingestion `/api/v2/audit/events/**` and heartbeats `/api/v2/instances/heartbeat` while enforcing JWT + roles on dashboard endpoints.
  - **`JwtTokenService`** ([JwtTokenService.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/security/service/JwtTokenService.java)): JJWT 0.12.x HMAC-SHA256 signing, claims extraction, and validity checking.
  - **`AuthService`** ([AuthService.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/security/service/AuthService.java)): Login, refresh token rotation, and logout.
  - **`AuthController`** ([AuthController.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/security/controller/AuthController.java)): Exposes `/api/v2/auth/login`, `/refresh`, `/logout`, `/me`.
  - **Seed Data**: Pre-seeded default admin user (`admin / Admin@12345`) in [data.sql](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/resources/data.sql).

---

## 3. Layered Production Code Structure & Common Layer

- **`ApiResponse<T>`** ([ApiResponse.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/common/response/ApiResponse.java)): Unified JSON envelope (`success`, `message`, `data`, `meta`, `requestId`, `timestamp`).
- **`Meta`** ([Meta.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/common/response/Meta.java)): Standard pagination metadata.
- **`ApiPaths`** ([ApiPaths.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/common/constants/ApiPaths.java)): Centralized path definitions.
- **`StatusCode`, `EventType`, `FunctionType`** ([StatusCode.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/common/enums/StatusCode.java)): Type-safe enums matching company standards.
- **`GlobalExceptionHandler`** ([GlobalExceptionHandler.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/config/GlobalExceptionHandler.java)): Handles 400 validation, 401 unauthenticated, 403 forbidden, 404 not found, and 500 server errors cleanly via `ApiResponse`.

---

## 4. Database & Performance Enhancements

- **`schema.sql`** ([schema.sql](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/resources/schema.sql)):
  - Added user tracking columns: `user_id`, `session_id`, `correlation_id`, `action_type`, `resource_type`, `is_error` to `audit_trace`.
  - Added span diagnostics: `db_query_count`, `cache_hit`, `error_type` to `audit_span`.
  - Created tables `sys_role`, `sys_auth_user`, `sys_refresh_token`.
  - Added indexes for fast filtering and trigram search on paths/URLs.
- **Resolved N+1 Queries**:
  - `updateInstanceStatsBulk` in [AuditCollectorServiceImpl.java](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/auditmesh-collector/src/main/java/com/auditmesh/collector/service/AuditCollectorServiceImpl.java) now queries in bulk with `findAllById` and persists with `saveAll`.
  - Added `@Modifying(clearAutomatically = true, flushAutomatically = true)` on repository cleanup queries.

---

## Verification & Next Steps

1. **Database Setup**: The schema and data scripts will execute automatically on application startup via `spring.sql.init`.
2. **First Login**: Use `POST /api/v2/auth/login` with username `admin` and password `Admin@12345` to obtain access & refresh tokens.
3. **Kafka Activation**: Set `KAFKA_ENABLED=true` and `auditmesh.audit.transport=KAFKA` to switch telemetry transport seamlessly to Apache Kafka.
