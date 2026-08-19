# 📖 AuditMesh Microservice Integration Guide

This guide walks you through connecting any Spring Boot microservice to the **AuditMesh** distributed auditing platform.

---

## Step 1: Add Maven Dependency

Add `auditmesh-starter` to your microservice `pom.xml`:

```xml
<dependency>
    <groupId>com.auditmesh</groupId>
    <artifactId>auditmesh-starter</artifactId>
    <version>1.0.0</version>
</dependency>
```

---

## Step 2: Configure `application.yml`

```yaml
auditmesh:
  audit:
    enabled: true
    application-name: user-service       # Name of your microservice
    instance-id: user-inst-01            # Unique instance ID
    environment: dev                     # Environment tag
    collector-url: http://localhost:8085  # AuditMesh Collector URL
    batch-size: 100                       # Batch size
    flush-interval-ms: 500                # Flush interval in ms
```

---

## Step 3: Add `@Auditable` Annotations

Annotate any Controller or Service class with `@Auditable`:

```java
package com.mycompany.user.controller;

import com.auditmesh.starter.annotation.Auditable;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/users")
@Auditable // <--- Automatically audits HTTP endpoints and method call trees!
public class UserController {
    // Controller logic...
}
```
