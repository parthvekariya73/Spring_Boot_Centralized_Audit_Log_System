# AuditMesh v2 — Complete Step-by-Step Setup & Testing Guide

Welcome to **AuditMesh v2**! This guide provides a complete, step-by-step walkthrough to build, start, test, and verify the entire AuditMesh ecosystem.

---

## 🏗️ Architecture & Component Overview

```
                      ┌──────────────────────────────────────────┐
                      │       auditmesh-dashboard (React)        │
                      │          http://localhost:3000           │
                      └────────────────────┬─────────────────────┘
                                           │ REST API
                                           ▼
┌─────────────────────────┐       ┌──────────────────────────────────────────┐
│     auditmesh-demo      │       │           auditmesh-collector            │
│  (Sample Microservice)  ├──────►│            (Collector Engine)            │
│  http://localhost:8086  │ HTTP  │          http://localhost:8085           │
└────────────┬────────────┘ Batch └────────────────────┬─────────────────────┘
             │                                         │ JPA / SQL
             ▼                                         ▼
   Starter AOP Aspects                     ┌─────────────────────────┐
 (@AuditableClass, etc.)                   │   PostgreSQL / MySQL    │
                                           └─────────────────────────┘
```

| Component | Tech Stack | Default Port | Description |
|---|---|---|---|
| **`auditmesh-collector`** | Spring Boot 3.2.x, Java 21, JPA | `8085` | Central collector engine for ingestion, storage, search & analytics |
| **`auditmesh-dashboard`** | React 19, Vite, TailwindCSS v4, Recharts | `3000` | Real-time observability dashboard (Dark Glassmorphism) |
| **`auditmesh-demo`** | Spring Boot 3.2.x, Java 21, starter lib | `8086` | Demo microservice emitting structured audit traces & heartbeats |
| **`auditmesh-starter`** | Spring Boot Auto-Configure library | — | Non-blocking AOP library included by microservices |

---

## 📋 Prerequisites

Before running AuditMesh v2, make sure you have:

1. **Java JDK 21+** (`java -version`)
2. **Apache Maven 3.8+** (`mvn -version`)
3. **Node.js 18+ & npm** (`node -v`, `npm -v`)
4. **Database**: PostgreSQL 14+ *(Recommended)*, MySQL 8.0+, or H2 *(In-memory)*

---

## 🚀 Step 1: Database Setup

### Option A: PostgreSQL Setup (Recommended)

1. Create database in PostgreSQL:
   ```sql
   CREATE DATABASE auditmesh_db;
   ```
2. Execute the provided schema script:
   - Script file: [`AuditMesh/docs/scripts/V2__schema_postgresql.sql`](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/docs/scripts/V2__schema_postgresql.sql)
   - Creates 4 tables (`audit_trace`, `audit_span`, `application_instance`, `audit_log_import`), 20+ performance indexes, analytics views, and automated cleanup function.

### Option B: MySQL Setup

1. Execute the MySQL schema script:
   - Script file: [`AuditMesh/docs/scripts/V2__schema_mysql.sql`](file:///c:/024_topia_user/parth_vekariya/projects/private_workspace/backend_workspace/Spring-Boot-Audit/AuditMesh/docs/scripts/V2__schema_mysql.sql)

### Option C: Quick In-Memory H2 DB Mode

For instant local testing without installing PostgreSQL, set database properties in `auditmesh-collector/src/main/resources/application.yml`:
```yaml
spring:
  datasource:
    url: jdbc:h2:mem:auditdb;DB_CLOSE_DELAY=-1;MODE=PostgreSQL
    driver-class-name: org.h2.Driver
    username: sa
    password: 
  jpa:
    database-platform: org.hibernate.dialect.H2Dialect
    hibernate:
      ddl-auto: update
```

---

## ⚡ Step 2: Build & Start the Backend Collector

### 1. Build the AuditMesh Modules
Open a terminal in the root `AuditMesh` directory:

```bash
cd AuditMesh
mvn clean install -DskipTests
```

### 2. Start `auditmesh-collector` (Port 8085)
```bash
cd auditmesh-collector
mvn spring-boot:run
```

### 3. Verify Collector Status
- **Swagger UI**: Open [`http://localhost:8085/swagger-ui/index.html`](http://localhost:8085/swagger-ui/index.html) in your browser.
- **Analytics Health Endpoint**: Test via cURL or browser:
  ```bash
  curl http://localhost:8085/api/v2/audit/analytics/summary
  ```
  Expected Response: `200 OK` with JSON KPIs.

---

## 🎨 Step 3: Start the AuditMesh Dashboard

### 1. Open Terminal in Dashboard Directory
```bash
cd AuditMesh/auditmesh-dashboard
```

### 2. Install Dependencies & Start Dev Server
```bash
npm install
npm run dev
```

### 3. Access Dashboard
Open your browser at **`http://localhost:3000`**

---

## 🧪 Step 4: Start the Demo Microservice (`auditmesh-demo`)

The `auditmesh-demo` microservice demonstrates how a real Spring Boot microservice integrates with `auditmesh-starter` to auto-capture audits and send heartbeats.

### 1. Start the Demo Service (Port 8086)
Open a new terminal window:

```bash
cd AuditMesh/auditmesh-demo
mvn spring-boot:run
```

### 2. Verify Instance Registration
Once started:
1. Go to **`http://localhost:3000/instances`** in your browser.
2. You will see `auditmesh-order-service` registered with an **`ACTIVE`** status dot and green heartbeat indicator!

---

## 🎯 Step 5: Test & Generate Live Audit Traces

Now send requests to `auditmesh-demo` to trigger class-level auditing (`@AuditableClass`), transaction grouping (`@BusinessRequest`), and method exclusion (`@NotAuditableFunction`).

### Test Command 1: Create an Order (POST request)
```bash
curl -X POST "http://localhost:8086/orders?customerId=CUST-1001&productId=PROD-77&quantity=3"
```
*Response*:
```json
{
  "orderId": "ORD-8492019381029",
  "customerId": "CUST-1001",
  "totalPrice": 149.97,
  "status": "CONFIRMED"
}
```

### Test Command 2: Get Order Details (GET request)
```bash
curl -X GET "http://localhost:8086/orders/ORD-8492019381029"
```
*Response*:
```json
{
  "orderId": "ORD-8492019381029",
  "status": "SHIPPED",
  "trackingNumber": "TRK-998877"
}
```

---

## 📊 Step 6: Verify Features in the Dashboard

Open **`http://localhost:3000`** and test each page:

### 1. 📈 Overview Page (`/`)
- **KPI Cards**: See live counts for **Total Requests**, **Error Rate (%)**, **Avg Response (ms)**, and **Active Instances**.
- **Charts**: Interactive area chart showing 24h request volume & error breakdown.
- **Top Slow Endpoints**: Table ranking endpoints by mean latency.

### 2. 🔍 Trace Explorer Page (`/traces`)
- Filter traces by **Application Name**, **Trace ID**, **HTTP Method**, **URL**, **Min Status Code**, or **Min Duration**.
- Click the 👁️ (Eye) icon on any row to open the **Trace Waterfall Modal**.

### 3. 🌿 Trace Waterfall Tree Modal (`/waterfall`)
- View full hierarchical call stack: `HTTP_REQUEST → CONTROLLER → SERVICE`.
- Expand/collapse spans.
- Click the `< / >` code icon on any span to inspectCaptured **Arguments JSON** & **Response JSON**.

### 4. 🖥️ Services & Instances Page (`/instances`)
- View all registered services, version numbers, IP addresses, and live request statistics.
- Filter by `ALL`, `ACTIVE`, or `OFFLINE`.
- Test deregistering an instance using the trash icon.

### 5. 📉 Analytics Page (`/analytics`)
- 5 interactive charts:
  1. **Error Rate Timeline** (Area chart)
  2. **Slowest Endpoints** (Horizontal Bar)
  3. **Busiest Endpoints by Request Volume** (Horizontal Bar)
  4. **Response Time Histogram** (Bar chart with latency buckets)
  5. **Latency Distribution** (Pie chart)
- Switch time range between `6h`, `12h`, `24h`, `2d`, and `7d`.

### 6. 📁 Log Import Page (`/import`)
- Test bulk importing logs asynchronously.
- Drag & drop a JSON, CSV, or legacy log file.
- Supported file formats:
  - `JSON_BATCH`: Array of audit events or NDJSON
  - `OLD_VERSION_LOG`: Legacy pipe-delimited format (`TIMESTAMP|TRACE_ID|SPAN_ID|APP|...`)
  - `CSV`: Comma-separated with header row
- Monitor real-time import job status polling (`PENDING → PROCESSING → COMPLETED`).

### 7. ⚙️ Settings Page (`/settings`)
- Click **"Test Connection"** to verify connection to `http://localhost:8085`.
- Toggle between **Dark Mode** and **Light Mode**.
- Click **"Open Swagger UI"** to open backend API docs.

---

## 🛠️ Step 7: How to Integrate AuditMesh v2 into Your Own Microservice

To add AuditMesh v2 non-blocking auditing to any Spring Boot 3.2+ microservice:

### 1. Add `auditmesh-starter` dependency to your `pom.xml`:
```xml
<dependency>
    <groupId>com.auditmesh</groupId>
    <artifactId>auditmesh-starter</artifactId>
    <version>2.0.0</version>
</dependency>
```

### 2. Configure `application.yml`:
```yaml
auditmesh:
  audit:
    enabled: true
    application-name: payment-service
    instance-id: payment-instance-01
    environment: prod
    collector-url: http://localhost:8085
    batch-size: 100
    flush-interval-ms: 500
```

### 3. Annotate your classes & methods:
```java
// Class-level auditing for all controller/service methods
@RestController
@RequestMapping("/payments")
@AuditableClass(value = FunctionType.CONTROLLER, businessContext = "PAYMENTS")
public class PaymentController {

    @PostMapping
    @BusinessRequest("PROCESS_PAYMENT_TX")
    public ResponseEntity<PaymentResponse> processPayment(@RequestBody PaymentRequest req) {
        return ResponseEntity.ok(paymentService.pay(req));
    }
}

@Service
@AuditableClass(FunctionType.SERVICE)
public class PaymentService {

    public PaymentResponse pay(PaymentRequest req) {
        // Automatically traced as a child span!
        return new PaymentResponse("SUCCESS");
    }

    @NotAuditableFunction("Exclude noisy helper from audit")
    public String generateNonce() {
        return UUID.randomUUID().toString();
    }
}
```

---

## ✅ Summary of Verification Checklist

- [x] Backend compiles clean with Java 21 & Spring Boot 3.2.x
- [x] Database schema deployed (`V2__schema_postgresql.sql` or `V2__schema_mysql.sql`)
- [x] Collector running on port `8085` (Swagger UI accessible)
- [x] Dashboard running on port `3000` (React Vite dev server)
- [x] Demo service running on port `8086` & sending heartbeats
- [x] HTTP requests auto-captured and displayed in Trace Explorer & Waterfall
- [x] All 7 Dashboard pages verified working
