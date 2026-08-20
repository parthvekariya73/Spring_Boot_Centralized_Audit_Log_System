# 🏗️ AuditMesh v2 — Complete System Architecture & Engineering Guide

> **AuditMesh v2** is a distributed, high-performance audit telemetry, trace logging, and distributed observability platform engineered for Spring Boot microservices. It delivers **zero thread-blocking** instrumentation, **asynchronous Kafka streaming**, **bulk batch persistence**, and a **modern real-time observability dashboard**.

---

## 📑 Table of Contents
1. [System Overview & Design Principles](#1-system-overview--design-principles)
2. [End-to-End System Architecture](#2-end-to-end-system-architecture)
3. [Sub-Project Breakdown](#3-sub-project-breakdown)
   - [auditmesh-starter (Client Library)](#31-auditmesh-starter-client-library)
   - [Kafka Messaging Backbone](#32-kafka-messaging-backbone)
   - [auditmesh-collector (Ingestion & Aggregation Engine)](#33-auditmesh-collector-ingestion--aggregation-engine)
   - [auditmesh-dashboard (Observability UI)](#34-auditmesh-dashboard-observability-ui)
   - [auditmesh-demo (Sample Microservice)](#35-auditmesh-demo-sample-microservice)
4. [Trace & Span Execution Lifecycle](#4-trace--span-execution-lifecycle)
5. [Kafka Ingestion & Failover Architecture](#5-kafka-ingestion--failover-architecture)
6. [Database Schema & Data Models](#6-database-schema--data-models)
7. [Security & Dynamic RBAC Architecture](#7-security--dynamic-rbac-architecture)
8. [Step-by-Step Deployment & Execution Guide](#8-step-by-step-deployment--execution-guide)

---

## 1. System Overview & Design Principles

AuditMesh is architected around four core software engineering principles:

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                                AUDITMESH CORE PILLARS                                   │
├────────────────────────────┬────────────────────────────┬───────────────────────────────┤
│  🚀 Zero Thread Blocking   │  🔗 Context Propagation   │  ⚡ High-Throughput Buffering │
│  Client application Tomcat  │  TraceId & SpanId persist  │  In-memory ring buffers and   │
│  threads never wait for     │  hierarchically via        │  Kafka streaming absorb burst │
│  network or DB I/O.        │  ThreadLocal & MDC logging.│  traffic without degradation. │
└────────────────────────────┴────────────────────────────┴───────────────────────────────┘
```

1. **Zero Thread Blocking**: Web request worker threads (Tomcat/Jetty/Undertow) are intercepted via servlet filters and AOP aspects in $O(1)$ in-memory operations. Audit dispatching is completely decoupled onto background daemon threads.
2. **Deterministic Context Propagation**: Every incoming request is tagged with a globally unique `TraceId`. Every method invocation inside services, repositories, and controllers receives a `SpanId` linked to its `parentSpanId`.
3. **Resilient Dual-Transport Ingestion**: High-volume event streaming via **Apache Kafka** with transparent auto-failover to **HTTP REST Batch Ingestion**.
4. **Relational Indexing & Fast Retrieval**: Optimized PostgreSQL schemas with GIN indexes (trigrams for search), composite indexes, and bulk batch insertion (batch size 500).

---

## 2. End-to-End System Architecture

```mermaid
flowchart TB
    subgraph ClientApp[" Microservice with auditmesh-starter "]
        A[Incoming HTTP Request] --> B[AuditMeshFilter]
        B --> C[TraceContext & MDC Setup]
        C --> D[Controller / Service / Repository]
        D -.->|AOP Interception| E[AuditAspect @AuditTrace]
        E -.->|Span Record| C
        D --> F[HTTP Response Sent to Client]
        
        B -->|Complete Trace + Spans| G[(In-Memory Ring Queue\nCapacity: 10,000)]
        H[HeartbeatScheduler] -->|Every 30s| I[Heartbeat Event]
    end

    subgraph Messaging[" Messaging Backbone (Apache Kafka) "]
        G -->|Async Batch Push| J[Kafka Producer]
        J -->|Topic: auditmesh-events| K[Kafka Cluster / Broker]
        G -.->|Fallback if Kafka Down| L[HTTP REST Client]
    end

    subgraph Collector[" auditmesh-collector (Port 8085) "]
        K -->|Multi-threaded Consumer| M[AuditEventKafkaConsumer]
        L -->|POST /api/v2/audit/events/batch| N[AuditIngestionController]
        I -->|POST /api/v2/instances/heartbeat| O[ApplicationController]
        
        M --> P[AuditCollectorServiceImpl]
        N --> P
        O --> Q[Instance Registry Manager]
        
        P -->|Bulk JDBC Batch Size: 500| R[(PostgreSQL Database)]
        Q -->|Upsert Instance Status| R
        
        S[AuditQueryController\n& AnalyticsService] -->|Query Traces & Stats| R
        T[AuthService & RoleService] -->|JWT Auth & Dynamic RBAC| R
    end

    subgraph Dashboard[" auditmesh-dashboard (React + Vite, Port 5173) "]
        U[Dashboard Overview & Health Stats]
        V[Trace Explorer & Multi-Filters]
        W[Flamegraph Waterfall Visualizer]
        X[Services & Instances Registry]
        Y[Analytics & Percentiles P50/P95/P99]
    end

    Dashboard <-->|JWT Authenticated REST API| Collector
```

---

## 3. Sub-Project Breakdown

```
Spring-Boot-Audit/AuditMesh
├── auditmesh-starter/     # Auto-configuring Spring Boot Starter library (Client SDK)
├── auditmesh-collector/   # High-throughput ingestion backend & query API (Spring Boot)
├── auditmesh-dashboard/   # Next-gen glassmorphism observability UI (React + Vite + TS)
├── auditmesh-demo/        # Example business microservice integrating the starter
└── docs/                  # Architecture, schema, and integration documentation
```

---

### 3.1 `auditmesh-starter` (Client Library)

The starter is a lightweight JAR included into any Spring Boot microservice. It auto-configures without boilerplate code.

#### Key Components:
- **`AuditMeshFilter`**:
  - Intercepts all incoming HTTP requests (`OncePerRequestFilter`).
  - Generates `traceId` (UUID) if not provided via incoming headers (`X-Trace-Id` / `X-Correlation-Id`).
  - Captures HTTP method, URI, query params, status code, remote IP, User-Agent, user ID from security context, request/response headers, and execution latency.
  - Automatically establishes SLF4J **MDC** logging context (`traceId`, `spanId`).
- **`TraceContext`**:
  - `ThreadLocal` manager maintaining the current trace state and span stack.
  - Generates parent-child relationships between execution spans.
- **`AuditAspect`**:
  - Spring AOP `@Around` advice intercepting methods annotated with `@AuditTrace` or classes under monitored packages (`@Service`, `@Repository`, `@RestController`).
  - Measures execution time in nanoseconds, captures serialized method arguments and return payloads (sanitized for sensitive data), captures thrown exceptions with full stack traces, and records DB query count metrics.
- **`KafkaAuditPublisher`**:
  - Collects finished traces from `AuditMeshFilter`.
  - Pushes to an internal non-blocking `ArrayBlockingQueue` (default capacity: 10,000).
  - Background daemon worker thread flushes batches asynchronously to Kafka topic `auditmesh-events`.
- **`AsyncBatchAuditPublisher` (HTTP Fallback)**:
  - Activates when Kafka is disabled or unavailable; sends JSON batches to collector endpoint `POST /api/v2/audit/events/batch`.
- **`HeartbeatScheduler`**:
  - Scheduled background task firing every 30 seconds to announce instance health, version, environment, and hostname to `/api/v2/instances/heartbeat`.

---

### 3.2 Kafka Messaging Backbone

Apache Kafka acts as the high-throughput shock absorber between hundreds of microservice instances and the collector backend.

```
┌────────────────────────┐
│ microservice-order-01  │───┐
└────────────────────────┘   │
┌────────────────────────┐   │   Produce (Async)    ┌───────────────────────────────────┐
│ microservice-order-02  │───┼─────────────────────>│       Topic: auditmesh-events     │
└────────────────────────┘   │                      │  (Partitions: 3+, Replication: 1+) │
┌────────────────────────┐   │                      └───────────────────────────────────┘
│ microservice-user-01   │───┘                                        │
                                                                      │ Consume (Batch)
                                                                      ▼
                                                    ┌───────────────────────────────────┐
                                                    │        auditmesh-collector        │
                                                    │  Consumer Group: auditmesh-group  │
                                                    │  Concurrency: 3 worker threads    │
                                                    └───────────────────────────────────┘
```

#### Kafka Configuration Specs:
- **Topic**: `auditmesh-events`
- **Key**: `applicationName` (or `instanceId`) to preserve per-instance ordering when desired.
- **Value**: JSON serialized `AuditEventPayload` containing the trace metadata and array of nested spans.
- **Consumer Group**: `auditmesh-collector`
- **Concurrency**: Configurable (default: 3 worker threads) with manual acknowledgment (`AckMode.MANUAL_IMMEDIATE` / `BATCH`).

---

### 3.3 `auditmesh-collector` (Ingestion & Aggregation Engine)

The collector is the central backend service (running on port `8085`) responsible for ingesting, storing, aggregating, and serving telemetry data.

#### Key Modules & Classes:
1. **Ingestion Layer**:
   - `AuditEventKafkaConsumer`: Consumes batches from Kafka and dispatches to ingestion service.
   - `AuditIngestionController`: REST batch ingestion fallback for non-Kafka setups.
2. **Persistence Layer**:
   - `AuditCollectorServiceImpl`: Unpacks trace and span entities and executes bulk inserts using Hibernate JDBC batching (`batch_size: 500`).
   - Tables: `audit_trace`, `audit_span`, `application_instance`.
3. **Query & Analytics APIs**:
   - `AuditQueryController`: Search, filter, and paginate traces with complex criteria (dates, duration, error status, HTTP method, user ID, application name, correlation ID).
   - `AnalyticsController`: Computes latency percentiles ($p_{50}, p_{90}, p_{99}$), error rates, throughput time-series, and slowest endpoint distributions.
4. **Instance Registry**:
   - `ApplicationController`: Tracks live instances, computes status (`ACTIVE`, `OFFLINE`, `DELETED`), and provides soft-delete / data cleanup.
5. **Security & Dynamic RBAC**:
   - `SecurityConfig`: Stateless Spring Security with JWT filter (`JwtAuthenticationFilter`).
   - `RoleService` & `RoleEntity`: **100% Dynamic database-backed role resolution** from `sys_role` (`ADMIN`, `OPERATOR`, `VIEWER`, or custom roles).
   - `AuthService`: Login, token refresh, and logout with bcrypt password encryption.

---

### 3.4 `auditmesh-dashboard` (Observability UI)

A modern, responsive React + TypeScript Single Page Application styled with clean dark-mode glassmorphism.

#### Dashboard Capabilities:
- **📊 Overview Dashboard**: Real-time summary tiles (Total Requests, Error Rate, Avg Latency, Active Instances), throughput area charts, error distribution charts, and recent slowest traces.
- **🔍 Trace Explorer**: Multi-dimensional search grid with live debounce, date pickers, status badges, column sorting, and error toggle.
- **⚡ Flamegraph & Waterfall Visualizer**: Interactive hierarchical span tree showing parent/child method execution, latency waterfalls, input parameters, return values, exception stack traces, and database query counters.
- **🖥️ Services & Instances**: Microservice topology grid with real-time heartbeat status, environment tags, metrics, and instance deregistration controls.
- **📈 Deep Analytics**: Percentile distribution ($p_{50}, p_{90}, p_{99}$), HTTP status breakdown, slowest methods hotspot analysis.
- **🔒 Security & Auth**: JWT session handling with automatic token refresh on expiration.

---

### 3.5 `auditmesh-demo` (Sample Microservice)

A ready-to-run Spring Boot application demonstrating realistic business endpoints:
- User management (`/api/users`)
- Order processing (`/api/orders`)
- Simulated payment exceptions (`/api/orders/pay`)
- Demonstrates nested `@AuditTrace` method spans across Controllers, Services, and Repositories.

---

## 4. Trace & Span Execution Lifecycle

The following sequence illustrates how a single HTTP request generates a complete distributed trace with child execution spans:

```mermaid
sequenceDiagram
    autonumber
    actor Client as Web Client / Browser
    participant Filter as AuditMeshFilter
    participant Context as TraceContext (ThreadLocal)
    participant Ctrl as OrderController
    participant Svc as OrderService (@AuditTrace)
    participant Repo as OrderRepository (@AuditTrace)
    participant Queue as RingBuffer Queue
    participant Kafka as Apache Kafka
    participant Collector as Collector Service
    participant DB as PostgreSQL

    Client->>Filter: HTTP POST /api/orders
    Filter->>Context: initTrace(traceId, url, method, clientIp, userAgent)
    Context-->>Filter: TraceContext established (MDC updated)
    
    Filter->>Ctrl: proceed(request)
    Ctrl->>Svc: createOrder(dto)
    Note over Svc: AOP Aspect intercepts method start
    Svc->>Context: pushSpan("OrderService.createOrder")
    
    Svc->>Repo: save(order)
    Note over Repo: AOP Aspect intercepts method start
    Repo->>Context: pushSpan("OrderRepository.save")
    Repo-->>Svc: order saved
    Note over Repo: AOP Aspect intercepts method end (duration recorded)
    Repo->>Context: popSpan()
    
    Svc-->>Ctrl: orderResponse
    Note over Svc: AOP Aspect intercepts method end
    Svc->>Context: popSpan()
    
    Ctrl-->>Filter: HTTP 201 Created
    Filter->>Context: closeTrace(statusCode=201, durationMs)
    Context-->>Filter: Complete AuditTrace (with nested Spans)
    
    Filter->>Queue: queue.offer(tracePayload) [Non-blocking <1ms]
    Filter-->>Client: Return HTTP 201 Response

    Note over Queue,Kafka: Asynchronous Background Thread
    Queue->>Kafka: send("auditmesh-events", tracePayload)
    Kafka->>Collector: onMessage(batch)
    Collector->>DB: Bulk Batch Insert (audit_trace, audit_span)
```

---

## 5. Kafka Ingestion & Failover Architecture

AuditMesh guarantees zero telemetry loss via intelligent dual-path delivery:

```mermaid
flowchart LR
    A[Client Request Finished] --> B{Is Kafka Enabled & Healthy?}
    
    B -->|Yes| C[KafkaAuditPublisher]
    C --> D[(ArrayBlockingQueue\nRing Buffer)]
    D -->|Async Worker| E[Kafka Broker\nTopic: auditmesh-events]
    E --> F[AuditEventKafkaConsumer]
    F --> G[AuditCollectorServiceImpl]
    
    B -->|No / Kafka Down| H[AsyncBatchAuditPublisher]
    H --> I[(In-Memory Batch Queue)]
    I -->|HTTP POST /api/v2/audit/events/batch| J[AuditIngestionController]
    J --> G
    
    G --> K[(PostgreSQL Database\nBatch Insert 500)]
```

### Reliability Guarantees:
- **Bounded Buffer**: Local buffer has a fixed capacity (default: 10,000 events) to prevent application OutOfMemory errors under downstream saturation.
- **Drop Policy**: If the queue fills up completely under sustained severe network partitions, non-critical telemetry drops gracefully without affecting application transactions.
- **Consumer Concurrency**: Kafka consumers process partitions in parallel with batch acknowledgments for high throughput.

---

## 6. Database Schema & Data Models

### Entity Relationship Diagram (PostgreSQL)

```mermaid
erDiagram
    sys_role ||--o{ sys_auth_user : "assigned to"
    sys_auth_user ||--o{ sys_refresh_token : "owns"
    application_instance ||--o{ audit_trace : "emits"
    audit_trace ||--|{ audit_span : "contains"

    sys_role {
        int role_id PK
        varchar role_name UK
        varchar description
    }

    sys_auth_user {
        bigserial user_id PK
        varchar username UK
        varchar password
        varchar email
        varchar full_name
        int role_id FK
        boolean is_active
        boolean is_locked
        timestamptz last_login
        int status
        timestamptz created_at
    }

    sys_refresh_token {
        bigserial token_id PK
        bigint user_id FK
        varchar token UK
        timestamptz expires_at
        boolean revoked
        varchar ip_address
    }

    application_instance {
        varchar instance_id PK
        varchar application_name
        varchar application_version
        varchar environment
        varchar hostname
        varchar ip_address
        timestamptz last_heartbeat
        varchar status
        int status_code
        bigint request_count
        bigint error_count
        double_precision avg_response_ms
    }

    audit_trace {
        varchar trace_id PK
        varchar application_name
        varchar instance_id FK
        varchar environment
        varchar http_method
        varchar url
        varchar client_ip
        int status_code
        bigint duration_ms
        int error_count
        varchar user_id
        varchar correlation_id
        boolean is_error
        jsonb tags
        timestamptz created_at
    }

    audit_span {
        varchar span_id PK
        varchar trace_id FK
        varchar parent_span_id
        varchar event_type
        varchar function_type
        varchar class_name
        varchar method_name
        text arguments_json
        text response_json
        text exception_class
        text exception_message
        bigint duration_ms
        bigint duration_nanos
        int db_query_count
        boolean cache_hit
        timestamptz created_at
    }
```

---

## 7. Security & Dynamic RBAC Architecture

AuditMesh v2 features a **100% dynamic, database-backed Role-Based Access Control (RBAC)** architecture:

```
┌───────────────────────────┐      ┌──────────────────────────┐
│   PostgreSQL: sys_role    │      │  PostgreSQL: sys_auth_user│
│  - role_id: 1 (ADMIN)     │◄────┐│  - username: admin       │
│  - role_id: 2 (VIEWER)    │     ││  - role_id: 1            │
│  - role_id: 3 (OPERATOR)  │     │└──────────────────────────┘
│  - role_id: N (CUSTOM...) │     │
└───────────────────────────┘     │
              ▲                   │
              │ JpaRepository     │ @ManyToOne
              │                   │
┌───────────────────────────┐     │
│       RoleService         │─────┘
│  (Thread-Safe In-Memory   │
│   Cache ConcurrentHashMap)│
└───────────────────────────┘
              ▲
              │ Resolves dynamic role name
              │
┌─────────────────────────────────────────────────────────────┐
│  AuthService & UserDetailsServiceImpl                       │
│  - JWT access token generation includes role claim          │
│  - Spring Security GrantedAuthority: ROLE_<DYNAMIC_ROLE>    │
└─────────────────────────────────────────────────────────────┘
```

- **No Hardcoded Enums/Switches**: Role IDs are dynamically resolved from `sys_role` via `RoleService`.
- **Stateless Authentication**: Access tokens (JWT, 15-minute expiry) + refresh tokens (revocable in `sys_refresh_token`).
- **Granular Endpoint Protection**:
  - `/api/v2/auth/**`: Public (login, refresh).
  - `/api/v2/instances/heartbeat` & `/api/v2/audit/events/**`: Public for internal service-to-service communication.
  - `/api/v2/audit/**` (GET): `ADMIN`, `OPERATOR`, `VIEWER`.
  - `/api/v2/instances/**` (DELETE): `ADMIN`, `OPERATOR`.
  - `/api/v2/auth/users/**`: `ADMIN` only.

---

## 8. Step-by-Step Deployment & Execution Guide

Follow these steps to run the complete AuditMesh ecosystem locally or in production.

### Step 1: Start Infrastructure (PostgreSQL + Kafka)

Using Docker Compose:

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15-alpine
    container_name: auditmesh-postgres
    environment:
      POSTGRES_DB: spring_boot_audit
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password123
    ports:
      - "5432:5432"

  zookeeper:
    image: confluentinc/cp-zookeeper:7.5.0
    container_name: auditmesh-zookeeper
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181

  kafka:
    image: confluentinc/cp-kafka:7.5.0
    container_name: auditmesh-kafka
    depends_on:
      - zookeeper
    ports:
      - "9092:9092"
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
```

Run:
```bash
docker compose up -d
```

---

### Step 2: Start `auditmesh-collector`

1. Configure `application.yml`:
   ```yaml
   spring:
     datasource:
       url: jdbc:postgresql://localhost:5432/spring_boot_audit
       username: postgres
       password: password123
     kafka:
       bootstrap-servers: localhost:9092
       enabled: true
   ```
2. Build and run:
   ```bash
   cd auditmesh-collector
   mvn spring-boot:run
   ```
   *The collector runs on `http://localhost:8085` and automatically applies `schema.sql` and `data.sql` on startup.*

---

### Step 3: Add `auditmesh-starter` to Your Microservices

1. In your microservice `pom.xml`:
   ```xml
   <dependency>
       <groupId>com.auditmesh</groupId>
       <artifactId>auditmesh-starter</artifactId>
       <version>2.1.0</version>
   </dependency>
   ```

2. In `application.yml`:
   ```yaml
   auditmesh:
     enabled: true
     application-name: order-service
     environment: dev
     collector-url: http://localhost:8085
     kafka:
       enabled: true
       bootstrap-servers: localhost:9092
       topic: auditmesh-events
   ```

3. Annotate business methods you want to trace with `@AuditTrace`:
   ```java
   @Service
   public class OrderService {

       @AuditTrace(businessRequestType = "CREATE_ORDER")
       public OrderResponse createOrder(CreateOrderRequest request) {
           // Business logic automatically instrumented into hierarchical execution spans!
           return orderRepository.save(order);
       }
   }
   ```

---

### Step 4: Start `auditmesh-dashboard`

1. Navigate to the dashboard directory and install dependencies:
   ```bash
   cd auditmesh-dashboard
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.
4. Sign in with your dashboard credentials to view live microservices, traces, flamegraphs, and analytics!

---

## 🎯 Architecture Summary Table

| Layer | Technology | Primary Function |
|---|---|---|
| **Instrumentation** | Spring AOP, Servlet Filters, ThreadLocal, MDC | Zero-blocking HTTP & method span capture |
| **Buffering** | `ArrayBlockingQueue` (Java Concurrent) | In-memory burst protection (capacity 10,000) |
| **Transport** | Apache Kafka / HTTP Fallback | Decoupled high-throughput streaming |
| **Ingestion Backend** | Spring Boot 3, Spring Data JPA, HikariCP | Bulk batch JDBC persistence (batch size 500) |
| **Database** | PostgreSQL 15+ (pg_trgm, JSONB, GIN) | Optimized relational storage & full-text indexing |
| **Security** | Spring Security 6, Stateless JWT, Dynamic RBAC | Dynamic `sys_role` table authorization |
| **Observability UI** | React 18, Vite, TypeScript, Lucide Icons | Real-time Explorer, Waterfall Flamegraphs, Topology |
