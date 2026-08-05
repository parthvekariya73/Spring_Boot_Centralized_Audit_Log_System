# ⚡ AuditMesh: High-Performance Distributed Audit Logging & Tracing Platform

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)](https://github.com/)
[![Java Version](https://img.shields.io/badge/java-17%2B-blue.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-2.7%2B%20%7C%203.x-green.svg)](https://spring.io/projects/spring-boot)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**AuditMesh** is a lightweight, non-blocking, distributed audit logging and execution tracing platform designed for modern microservice architectures.

---

## ✨ Features

- **⚡ Zero Request Latency (< 1ms Overhead)**: Uses background thread batching via a ring queue to publish events without blocking incoming HTTP requests.
- **🌲 Hierarchical Waterfall Traces**: Automatically tracks execution call trees (`TraceId`, `SpanId`, `ParentSpanId`) across controllers, services, and methods.
- **📊 Relational Database Storage**: High-performance PostgreSQL DDL schema indexed for instant query filtering on microservices, HTTP methods, URLs, status codes, and execution duration.
- **🎨 Glassmorphic Explorer Dashboard**: Includes a responsive web interface featuring a trace search grid, microservice instance monitoring, and a waterfall execution call tree modal.
- **☕ Java 17 LTS Ready**: Built on Spring Boot AutoConfiguration for seamless one-line integration via `@Auditable`.

---

## 🏗️ System Architecture

```
                               ┌────────────────────────────────┐
                               │  AuditMesh Dashboard (UI)      │
                               └───────────────▲────────────────┘
                                               │ (REST Search API)
                               ┌───────────────┴────────────────┐
                               │ AuditMesh Collector (Port 8085)│
                               └───────────────▲────────────────┘
                                               │ (Async Batch POST)
        ┌──────────────────────────────────────┴──────────────────────────────────────┐
        │                                                                             │
┌───────┴─────────────┐                                                       ┌───────┴─────────────┐
│ Microservice A      │                                                       │ Microservice B      │
│ (auditmesh-starter) │                                                       │ (auditmesh-starter) │
└─────────────────────┘                                                       └─────────────────────┘
```

---

## 🚀 Quickstart

### 1. Add `auditmesh-starter` to your microservice (`pom.xml`)
```xml
<dependency>
    <groupId>com.auditmesh</groupId>
    <artifactId>auditmesh-starter</artifactId>
    <version>1.0.0</version>
</dependency>
```

### 2. Configure `application.yml`
```yaml
auditmesh:
  audit:
    enabled: true
    application-name: order-service
    instance-id: order-instance-01
    environment: dev
    collector-url: http://localhost:8085
```

### 3. Annotate Controllers & Services
```java
@RestController
@RequestMapping("/orders")
@Auditable
public class OrderController {
    // AuditMesh automatically records request payloads, durations, and nested method calls!
}
```

---

## ⚙️ Configuration Reference

| Property | Default | Description |
|---|---|---|
| `auditmesh.audit.enabled` | `true` | Enables or disables AuditMesh auditing. |
| `auditmesh.audit.application-name` | `auditmesh-service` | Microservice identifier. |
| `auditmesh.audit.instance-id` | `[random-uuid]` | Unique node/instance ID. |
| `auditmesh.audit.collector-url` | `http://localhost:8085` | Ingestion endpoint URL of AuditMesh Collector. |
| `auditmesh.audit.batch-size` | `100` | Maximum events sent per background HTTP batch. |
| `auditmesh.audit.flush-interval-ms` | `500` | Background flush interval in milliseconds. |

---

## 🔌 REST API Endpoints (Collector)

* **`POST /api/v1/audit/events/batch`**: Ingest background audit event batches.
* **`POST /api/v1/audit/search`**: Search trace logs by application name, status code, URL, and duration filters.
* **`GET /api/v1/audit/trace/{traceId}`**: Fetch full hierarchical trace call tree.
* **`GET /api/v1/audit/instances`**: List active registered microservice instances.

---

## 📄 License

AuditMesh is open-source software licensed under the [MIT License](LICENSE).
