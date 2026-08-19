# 📐 AuditMesh Technical Architecture

This document provides a deep technical architectural breakdown of **AuditMesh**.

---

## 1. High-Level Design Principles

AuditMesh is engineered around three core principles:
1. **Zero Thread-Blocking**: Web application worker threads (Tomcat/Jetty) must never wait for audit network requests or DB transactions.
2. **Deterministic Context Propagation**: `TraceId` and `SpanId` hierarchy must persist across Spring controller endpoints, service methods, and child executions via ThreadLocal and MDC context.
3. **Relational Indexing**: Bulk ingested traces must be stored with performance-indexed query keys to support fast search across millions of records.

---

## 2. Ingestion Pipeline & Queue Architecture

```
[ HTTP Web Thread ]
        │
        ▼ (Intercepted by AuditMeshFilter & AuditMeshAspect)
[ TraceContext.pushSpan() ]
        │
        ▼ (Non-blocking ArrayBlockingQueue.offer())
[ AsyncBatchAuditPublisher Queue ] ──(Capacity: 10,000)
        │
        ▼ (Daemon Flusher Thread every 500ms)
[ HTTP POST /api/v1/audit/events/batch ]
        │
        ▼
[ AuditMesh Collector Service (Port 8085) ]
        │
        ▼ (Ordered Bulk JPA Batch Ingestion)
[ PostgreSQL Database (audit_trace & audit_span) ]
```

---

## 3. Database Schema Design

- **`audit_trace`**: Holds the root HTTP request metadata (URL, Method, Status Code, Client IP, Application Name, Duration).
- **`audit_span`**: Holds method execution details (Class Name, Method Name, Arguments JSON, Response JSON, Exception Class, Exception Message, Duration in Nanos). Linked to `audit_trace` via foreign key `trace_id`.
- **`application_instance`**: Tracks active microservice instance heartbeats and health status.
