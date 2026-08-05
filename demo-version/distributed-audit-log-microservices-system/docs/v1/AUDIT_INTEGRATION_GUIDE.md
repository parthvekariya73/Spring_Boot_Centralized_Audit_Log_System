# 📖 `safephv-audit` System Integration Guide

Welcome to the **`safephv-audit`** distributed auditing and tracing system! 

---

## 💡 IMPORTANT NOTE: `safephv-audit-starter` is a Library, NOT an App!

> [!IMPORTANT]
> **You DO NOT run `safephv-audit-starter` directly.**
> * It is a **Maven JAR Library** (like Lombok or Jackson), which is why it has no `@SpringBootApplication` main class.
> * It gets loaded automatically inside **your microservice** when your microservice starts!

---

## 🧩 How the 3 Components Work Together

| Component | Type | How to Run It |
|---|---|---|
| **`safephv-audit-collector`** | **Runnable Spring Boot Server** | Run `SafephvAuditCollectorApplication.java` (Port 8085). |
| **`index.html`** | **Web Frontend** | Open `index.html` in any browser. |
| **`safephv-audit-starter`** | **Maven Library (JAR)** | Add to your microservice `pom.xml`. It auto-starts when your microservice runs! |
| **`safephv-demo-service`** | **Sample Microservice** | Run `SafephvDemoApplication.java` (Port 8086) to test `safephv-audit-starter`. |

---

## 🏗️ Execution Architecture

```
 [ Your Microservice (Port 8086) ]
      └─ imports: safephv-audit-starter (auto-records in background)
                  │
                  ▼ (Async HTTP Batch)
 [ safephv-audit-collector (Port 8085) ]
                  │
                  ▼ (REST APIs)
 [ index.html Dashboard (Browser) ]
```

---

## 🧪 Quick 3-Step Demo Test

To see the system in action right now:

### Step 1: Start `safephv-audit-collector`
Run `SafephvAuditCollectorApplication.java` (runs on port **8085**).

### Step 2: Start `safephv-demo-service`
Run `SafephvDemoApplication.java` (runs on port **8086**).
* `safephv-demo-service` includes `safephv-audit-starter` as a dependency and automatically starts recording!

### Step 3: Test and View Traces
1. Send a test HTTP request to the demo service:
   ```http
   POST http://localhost:8086/orders?customerId=CUST1&productId=PROD99&quantity=2
   ```
2. Open `index.html` in your browser. You will see the live trace and method execution tree!

---

## 🔌 How to Add `safephv-audit-starter` to Your Own Microservice

### Step 1: Add Dependency to your `pom.xml`
```xml
<dependency>
    <groupId>com.safephv</groupId>
    <artifactId>safephv-audit-starter</artifactId>
    <version>1.0.0</version>
</dependency>
```

### Step 2: Add Config to `application.yml`
```yaml
safephv:
  audit:
    enabled: true
    application-name: my-microservice-name
    instance-id: instance-01
    collector-url: http://localhost:8085
```

### Step 3: Add `@Auditable` to Controllers / Services
```java
@RestController
@Auditable
public class MyController {
    // Audit starter automatically records all endpoint calls!
}
```
