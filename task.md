## Phase 1: Project Scaffolding & Root POM
- [x] Update root pom.xml (Spring Boot 3.2.x, Java 21, Kafka BOM)
- [x] Update auditmesh-starter/pom.xml
- [x] Update auditmesh-collector/pom.xml

## Phase 2: auditmesh-starter Enhancements
- [x] Enhanced AuditMeshProperties.java (request/response body, excludePatterns, tags)
- [x] Enhanced AuditEvent.java (requestBody, responseBody, userAgent, tags, functionType)
- [x] Enhanced EventType.java enum (added BUSINESS_OPERATION)
- [x] Enhanced TraceContext.java (W3C traceparent support)
- [x] Enhanced TraceInfo.java
- [x] Enhanced AuditMeshFilter.java (body capture, headers)
- [x] Enhanced AuditMeshAspect.java (@AuditableClass, @NotAuditableFunction, @BusinessRequest, FunctionType resolution)
- [x] New HeartbeatScheduler.java
- [x] Enhanced AsyncBatchAuditPublisher.java (retry, drain on shutdown)
- [x] New annotations: Auditable.java, IgnoreAudit.java
- [x] New annotations: AuditableClass.java, NotAuditableFunction.java, BusinessRequest.java, FunctionType.java
- [x] Updated AuditMeshAutoConfiguration.java

## Phase 3: auditmesh-collector Enhancements
- [x] New application.yml (profiles: dev/prod, HikariCP, Kafka consumer config)
- [x] New V2 PostgreSQL schema.sql (all enhanced tables + indexes)
- [x] Enhanced entity: AuditTrace.java (requestBody, responseBody, userAgent, tags JSONB)
- [x] Enhanced entity: AuditSpan.java (functionType, businessRequestType, packagePath)
- [x] Enhanced entity: ApplicationInstanceEntity.java (version, hostname, ip, stats)
- [x] New entity: AuditLogImport.java (batch import tracking)
- [x] Enhanced repositories (custom JPQL + native analytics queries + histogram methods)
- [x] New AuditLogImportRepository.java
- [x] Enhanced AuditCollectorServiceImpl.java (bulk saveAll, dedup, analytics, deleteByApplicationAndInstance)
- [x] New AnalyticsService.java (summary, error-rate, top-endpoints slowest/busiest, response-time-histogram)
- [x] New LogImportBatchService.java (async file parsing: JSON_BATCH / OLD_VERSION_LOG / CSV)
- [x] New DTOs: SearchRequestDto, AuditEventDto, TraceTreeDto, SpanNodeDto, AnalyticsSummaryDto, EndpointStatDto, HourlyStatDto
- [x] Enhanced AuditIngestionController.java (/api/v2/audit/events/batch)
- [x] Enhanced AuditQueryController.java (all search + analytics endpoints incl. error-rate, histogram, top-endpoints busiest/slowest, cleanup)
- [x] New ApplicationController.java (heartbeat, instances list/get/deregister, data cleanup)
- [x] New LogImportController.java (file upload, job status, list, format discovery)
- [x] CorsConfig.java
- [x] GlobalExceptionHandler.java
- [x] OpenApiConfig.java (SpringDoc / Swagger UI)
- [x] AuditEventKafkaConsumer.java (Kafka consumer)

## Phase 4: auditmesh-dashboard (React + Vite + TailwindCSS)
- [x] Vite React + TypeScript + TailwindCSS v4 project initialized
- [x] Design system (index.css — glassmorphism dark mode, tokens, card/table/button/badge styles)
- [x] API service layer (api.ts — all endpoints with TypeScript types)
- [x] Layout: Sidebar component (nav, logo, active states)
- [x] Layout: TopBar component (clock, refresh, auto-refresh, theme toggle)
- [x] Dashboard Overview page (KPI cards, area chart, bar chart, slow endpoints table)
- [x] Trace Explorer page (paginated table + 8-field filter builder)
- [x] Trace Waterfall modal (recursive span tree, color-coded, JSON viewer, exception details)
- [x] Services & Instances page (card grid, heartbeat status, live stats, deregister)
- [x] Analytics page (error rate area chart, slowest/busiest horizontal bar charts, histogram, pie chart)
- [x] Log Import page (drag & drop upload, format selector, job status table)
- [x] Settings page (collector URL + connection test, theme toggle, Swagger UI link)
- [x] Dark mode glassmorphism theme (default) + Light mode toggle
- [x] Build verified: ✓ 2428 modules transformed, 9.58s

## Phase 5: auditmesh-starter Deep Enhancements
- [x] @AuditableClass annotation (class-level audit coverage with FunctionType, businessContext)
- [x] @NotAuditableFunction annotation (method-level opt-out from class audit)
- [x] @BusinessRequest annotation (business transaction entry point marker)
- [x] FunctionType enum (CONTROLLER, SERVICE, REPOSITORY, INTEGRATION, SCHEDULER, SECURITY, CACHE, LISTENER, COMPONENT, UNKNOWN)
- [x] AuditMeshAspect upgraded: 3 separate pointcuts + FunctionType resolution heuristic
- [x] EventType.BUSINESS_OPERATION added
- [ ] LMAX Disruptor ring buffer upgrade (optional — complex, deferred to future phase)

## Phase 6: auditmesh-collector Deep Enhancements
- [x] AnalyticsService.java (dedicated service, 6 analytics methods)
- [x] ApplicationController.java (heartbeat endpoint, list/get/deregister, data cleanup)
- [x] AuditLogImport.java entity + AuditLogImportRepository.java
- [x] LogImportBatchService.java (async, 3 formats: JSON_BATCH / OLD_VERSION_LOG / CSV)
- [x] LogImportController.java (upload, status polling, list, formats)
- [x] AuditQueryController upgraded (error-rate, histogram, top-endpoints busiest/slowest, cleanup, backward-compat aliases)
- [x] AuditTraceRepository upgraded (findTopEndpointsByVolume + histogram count methods)
- [x] AuditCollectorService interface + impl (deleteByApplicationAndInstance)
- [ ] MySQL schema.sql equivalent — created in docs/scripts/V2__schema_mysql.sql ✓
- [ ] Spring Batch formal integration (using custom async service instead)

## Phase 7: auditmesh-dashboard (same as Phase 4 — complete)
- [x] All pages complete (see Phase 4)
- [ ] Log Import page — done ✓
- [ ] AG-Grid style virtual scrolling (deferred — recharts + standard table used instead)

## Phase 8: docs
- [x] docs/scripts/V2__schema_postgresql.sql (complete DDL: 4 tables, 20+ indexes, views, cleanup function)
- [x] docs/scripts/V2__schema_mysql.sql (MySQL 8.0+ compatible DDL)
- [ ] docs/API.md
- [ ] docs/MIGRATION.md

## Phase 9: Demo & Verification
- [ ] Update auditmesh-demo to use v2 starter
- [ ] Postman collection update
- [ ] README.md v2 update
