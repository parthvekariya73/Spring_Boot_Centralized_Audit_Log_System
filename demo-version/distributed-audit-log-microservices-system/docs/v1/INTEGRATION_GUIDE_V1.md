# 📖 Distributed Audit System - Integration Guide (Version 1)

Welcome to **Version 1** of the High-Performance Distributed Auditing & Tracing System!

---

## 💡 System Architecture Overview (V1)

| Module | Component Type | Function |
|---|---|---|
| **Audit Collector** | Runnable Spring Boot Server (Port 8085) | Central backend service storing traces & spans in PostgreSQL. |
| **Audit Dashboard** | HTML5 Web Dashboard | Browser UI for trace search & execution waterfall tree view. |
| **Audit Starter** | Maven Library (JAR) | Non-blocking ring-buffer recorder embedded in microservices. |
| **Demo Service** | Sample Microservice (Port 8086) | Reference application illustrating audit annotations. |

---

## 🏗️ Quickstart Guide (V1)

```
 [ Your Microservice ] ──( audit-starter )──> [ audit-collector:8085 ] ──> [ Dashboard UI ]
```

### 1. Add Starter Dependency
Add the starter library to your microservice `pom.xml`:
```xml
<dependency>
    <groupId>com.pulsetrace</groupId>
    <artifactId>pulsetrace-audit-starter</artifactId>
    <version>1.0.0</version>
</dependency>
```

### 2. Configure `application.yml`
```yaml
pulsetrace:
  audit:
    enabled: true
    application-name: my-microservice-name
    instance-id: instance-01
    collector-url: http://localhost:8085
```

### 3. Add `@Auditable` to Controllers & Services
```java
@RestController
@Auditable
public class MyController {
    // Automatically records endpoints and execution call trees!
}
```

---

## 📅 Version 1 Release Notes

- **Asynchronous Non-Blocking Worker**: Queue-based background batching for zero web request latency.
- **Hierarchical Tracing**: `TraceId`, `SpanId`, and `ParentSpanId` schema for instant tree rendering.
- **Relational Storage**: PostgreSQL schema with indexes on `trace_id`, `parent_span_id`, `application_name`, and `created_at`.
- **JDK Support**: Fully updated and tested on Java 17 LTS.
