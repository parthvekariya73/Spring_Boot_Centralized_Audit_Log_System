# AuditMesh v2 Backend Overhaul — Task List

## Phase 1 — Schema Enhancements
- [x] Update `schema.sql` — add `user_id`, `session_id`, `correlation_id`, `action_type`, `resource_type`, `is_error` to `audit_trace`
- [x] Update `schema.sql` — add `db_query_count`, `cache_hit`, `error_type` to `audit_span`
- [x] Update `schema.sql` — add `sys_auth_user`, `sys_refresh_token`, `sys_role` tables
- [x] Create `data.sql` seed file for roles + admin user (`admin / Admin@12345`)

## Phase 2 — JWT + RBAC Security
- [x] Add `spring-boot-starter-security` + `jjwt-api`, `jjwt-impl`, `jjwt-jackson` (0.12.6) to `pom.xml`
- [x] Create `common/enums/StatusCode.java`
- [x] Create `security/entity/UserEntity.java`
- [x] Create `security/entity/RefreshTokenEntity.java`
- [x] Create `security/repository/UserRepository.java`
- [x] Create `security/repository/RefreshTokenRepository.java`
- [x] Create `security/dto/LoginRequest.java`
- [x] Create `security/dto/TokenResponse.java`
- [x] Create `security/dto/RefreshTokenRequest.java`
- [x] Create `security/config/JwtProperties.java`
- [x] Create `security/service/JwtTokenService.java`
- [x] Create `security/service/AuthService.java`
- [x] Create `security/service/UserDetailsServiceImpl.java`
- [x] Create `security/filter/JwtAuthenticationFilter.java`
- [x] Create `security/config/SecurityConfig.java`
- [x] Create `security/controller/AuthController.java`

## Phase 3 — Code Structure Restructure
- [x] Create `common/response/ApiResponse.java`
- [x] Create `common/response/Meta.java`
- [x] Create `common/constants/ApiPaths.java`
- [x] Create `common/enums/EventType.java`, `FunctionType.java`
- [x] Create `common/exception/ResourceNotFoundException.java`
- [x] Update `GlobalExceptionHandler.java` to use `ApiResponse`
- [x] Update `AuditEventDto.java`, `AuditTrace.java`, `AuditSpan.java`, `TraceTreeDto.java`, `SpanNodeDto.java`, `SearchRequestDto.java`

## Phase 4 — Kafka Hardening (Collector)
- [x] Create `kafka/KafkaConsumerConfig.java` with retry, DLT (`auditmesh-events.DLT`), manual ack, 3-worker concurrency
- [x] Update `AuditEventKafkaConsumer.java` with manual `Acknowledgment` + re-throw for DLT
- [x] Update `application.yml` Kafka section — manual ack mode, DLT serializer, JWT properties

## Phase 5 — Starter Kafka Publisher
- [x] Create `AuditPublisher.java` interface
- [x] Create `KafkaAuditPublisher.java` in starter (non-blocking, micro-batching, LZ4)
- [x] Update `AsyncBatchAuditPublisher.java` to implement `AuditPublisher`
- [x] Update `AuditMeshAutoConfiguration.java` with factory pattern for HTTP vs KAFKA
- [x] Update starter `pom.xml` with `kafka-clients` optional dependency

## Phase 6 — Bug Fixes & Performance
- [x] Fix `@Modifying(clearAutomatically = true, flushAutomatically = true)` on `markStaleInstancesOffline`
- [x] Fix N+1 in `updateInstanceStatsBulk` using bulk `findAllById` and single `saveAll`
- [x] Added composite & trigram indexes for `user_id`, `action_type`, `correlation_id`, `is_error` in `schema.sql`
