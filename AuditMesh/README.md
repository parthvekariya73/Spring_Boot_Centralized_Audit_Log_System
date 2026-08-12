# AuditMesh v2 — Enterprise Distributed Audit Logging & Observability System

AuditMesh v2 is a high-performance, non-blocking distributed audit logging, tracing, and analytics platform built for Spring Boot microservices.

---

## 🌟 Key Features in Version 2

- **⚡ Zero-Latency Overhead**: Asynchronous ring-buffer batch publishing — application thread is never blocked.
- **🏷️ Smart Annotation Model**:
  - `@AuditableClass`: Class-level coverage with automatic method categorization (`FunctionType`).
  - `@BusinessRequest`: Transcendent business operation tracking across microservice calls.
  - `@NotAuditableFunction`: Method-level opt-out for noisy helper methods.
- **📊 Modern Dashboard v2**: Built with React 19, Vite, TailwindCSS v4, and Recharts. Features dark glassmorphism styling, live clock, auto-refresh, and light mode toggle.
- **🌿 Hierarchical Trace Waterfall**: Trace correlation with parent-child span trees, execution duration metrics, exception details, and argument/response JSON inspection.
- **📈 Analytics Engine**: Error rate timelines, slowest & busiest endpoints, response time histograms, and latency distribution charts.
- **📁 Async Bulk Log Import**: Multipart upload for JSON_BATCH, legacy pipe-delimited logs, and CSV files with real-time job status polling.
- **💓 Heartbeat & Instance Health**: Automatic microservice instance registration, heartbeat tracking, and stale node detection.

---

## 📖 Step-by-Step Guide & Documentation

For full setup, database initialization, running the collector & dashboard, and testing with the demo microservice, see the comprehensive guide:

👉 **[AuditMesh v2 Getting Started & Testing Guide](docs/v2_getting_started_and_testing_guide.md)**

---

## 🚀 Quick Launch Summary

```bash
# 1. Build project
cd AuditMesh
mvn clean install -DskipTests

# 2. Start Collector (Port 8085)
cd auditmesh-collector
mvn spring-boot:run

# 3. Start Dashboard (Port 3000)
cd ../auditmesh-dashboard
npm install && npm run dev

# 4. Start Demo Microservice (Port 8086)
cd ../auditmesh-demo
mvn spring-boot:run
```

---

## 🏛️ Project Structure

```
AuditMesh/
├── auditmesh-starter/       # Auto-configuration AOP library (Spring Boot 3.2, Java 21)
├── auditmesh-collector/     # Central collector engine (REST, JPA, Analytics, Log Import)
├── auditmesh-dashboard/     # React 19 + Vite + TailwindCSS v4 observability UI
├── auditmesh-demo/          # Sample microservice demonstrating v2 annotations
└── docs/
    ├── v2_getting_started_and_testing_guide.md
    └── scripts/
        ├── V2__schema_postgresql.sql
        └── V2__schema_mysql.sql
```
