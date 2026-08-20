---
name: transaction-pages-generator
description: Skill to design, structure, and generate complex transaction page logic (e.g. Purchase Orders, GRNs, Target Plans, DCR logs) requiring header-detail modeling, state machines, async pipelines, and strict rollback controls.
---

# Skill: Transactional Pages Generator (Reference)

You are a coding agent specialized in developing transactional modules for Spring Boot projects. Transactional modules are operations that require updating multiple tables, tracking header progress states (Draft, Submitted, Approved), and aggregating transactional values.

---

## 1. Parameters
When generating or editing transaction scripts:
* `[package_root_path]`: Root project package.
* `[module_name]`: Module folder name.
* `[HeaderName]`: Name of the parent transaction entity (e.g. `PurchaseOrder`).
* `[DetailName]`: Name of the child detail entity (e.g. `PurchaseOrderItem`).
* `[HeaderEntity]`: Full parent entity type name.
* `[DetailEntity]`: Full child entity type name.
* `[header_table]`: Database header table name.
* `[detail_table]`: Database detail table name.

---

## 2. Core Design Patterns of Transactional Modules

When generating or modifying transaction logic, you must implement these five core patterns:

```mermaid
graph TD
    A[API Request: Payload] --> B[Phase 1: Multi-Layer Validation]
    B --> C[Phase 2: Save Header State]
    C --> D[Phase 3: Process Details / Line Items]
    D --> E[Phase 4: Calculate Totals / Business Logic]
    E --> F[Phase 5: Status State Transitions]
    F --> G[Database Commit / Cache Eviction]
```

### 2.1. Header-Detail (Master-Child) Data Model
Transactions must split data into:
* **Header Entity**: Stores summary metrics, status, IDs of parties involved, and creation details (e.g., `[HeaderName]Entity`).
* **Detail/Item Entity**: Stores individual line items or logs (e.g., `[DetailName]Entity`). They link back to the header using a foreign key (`[headerName]Id`).

### 2.2. Multi-Layer Validation Flow
Do not perform database modifications until all checks pass:
1. **Access Validation**: Verify user role permissions from security helper context.
2. **Reference Integrity**: Resolve UUIDs of dependent fields to internal Database IDs (e.g., check parent, supplier, requester IDs) and throw error if missing.
3. **Logical Constants Validation**: Check dates (e.g., ensure dates are logical, valid, and not in the past).
4. **Duplicate Prevention**: Query repository to verify no active/pending duplicate transaction exists for the given period or resource.

### 2.3. Status State Machine (State Transitions)
Transactions represent a state workflow. You must define status constants (as Long IDs or code constants):
* Status Constants: `DRAFT = 1L`, `SUBMITTED = 2L`, `APPROVED = 3L`, `CANCELLED = 6L`, etc.
* State transitions must validate the current state before applying updates (e.g., "Only DRAFT POs can be submitted").

### 2.4. Business Calculation Engine
Create helper methods to aggregate detailed rows into summary fields:
* Sum totals: Item amounts, tax ratios, discounts, net prices.
* Dynamic aggregations: Check for duplicates/frequencies (e.g. check if a record was already updated/visited in the month/year before incrementing counters).

### 2.5. Async Processing & Decoupled Architecture
High-overhead calculations (e.g., recalculating actual monthly metrics after submitting daily logs) must run asynchronously:
* Use `@Async` annotations on service methods.
* Configure method return type to `void`.
* Keep the main user thread fast and unblocked.

### 2.6. Date/Time Response Formatting Rule
* In Response DTOs, all date/time fields (`LocalDateTime`, `createdAt`, `updatedAt`, `initialReceiptDate`, etc.) must be defined as `String`.
* In Mapper implementations, convert `LocalDateTime` values to ISO UTC string at response time using `CommonUtil.formatUtc(date)` (e.g., `.createdAt(CommonUtil.formatUtc(entity.getCreatedAt()))`).

---

## 3. Actionable Code Blueprint

Use the template below as your blueprint when writing transactional service layers:

```java
package [package_root_path].module.[module_name].service.impl;

import [package_root_path].module.[module_name].dto.request.[HeaderName]CreateRequestDTO;
import [package_root_path].module.[module_name].dto.request.[HeaderName]ItemRequestDTO;
import [package_root_path].module.[module_name].dto.response.[HeaderName]ResponseDTO;
import [package_root_path].module.[module_name].entity.[HeaderName]Entity;
import [package_root_path].module.[module_name].entity.[DetailName]Entity;
import [package_root_path].module.[module_name].repository.[DetailName]Repository;
import [package_root_path].module.[module_name].repository.[HeaderName]Repository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true) // Read-only by default for performance
public class [HeaderName]ServiceImpl implements [HeaderName]Service {

    private final [HeaderName]Repository headerRepository;
    private final [DetailName]Repository detailRepository;

    // Standard state indicators
    private static final Long STATUS_DRAFT = 1L;
    private static final Long STATUS_SUBMITTED = 2L;

    @Override
    @Transactional // Explicit write transaction
    @CacheEvict(value = "[header_table]s", allEntries = true)
    public [HeaderName]ResponseDTO create[HeaderName]([HeaderName]CreateRequestDTO request) {
        log.info("Starting creation transaction");

        // 1. Validation Phase
        validateRoleAccess();
        validateEntitiesExist(request);
        validateDates(request);

        // 2. Build and save parent header
        [HeaderName]Entity header = new [HeaderName]Entity();
        header.setStatusId(STATUS_DRAFT);
        header = headerRepository.save(header);

        // 3. Process and save children line items
        saveLineItems(header.getId(), request.getItems());

        // 4. Calculate Summary Fields
        recalculateTotals(header);
        headerRepository.save(header);

        return fetchByUuid(header.getUuid());
    }

    @Override
    @Transactional
    public [HeaderName]ResponseDTO submit[HeaderName](UUID uuid) {
        [HeaderName]Entity header = headerRepository.findByUuid(uuid)
                .orElseThrow(() -> new RuntimeException("Resource not found"));

        // State Machine transition constraint check
        if (!STATUS_DRAFT.equals(header.getStatusId())) {
            throw new RuntimeException("Only draft status can be submitted");
        }

        header.setStatusId(STATUS_SUBMITTED);
        headerRepository.save(header);
        return fetchByUuid(uuid);
    }

    private void recalculateTotals([HeaderName]Entity header) {
        List<[DetailName]Entity> items = detailRepository.findByHeaderId(header.getId());
        BigDecimal totalAmount = items.stream()
                .map(item -> item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        header.setTotalAmount(totalAmount);
    }

    private void validateRoleAccess() {
        // Implement authorization check
    }

    private void validateEntitiesExist([HeaderName]CreateRequestDTO request) {
        // Implement existence validations
    }

    private void validateDates([HeaderName]CreateRequestDTO request) {
        // Implement date business constraints validations
    }

    private void saveLineItems(Long headerId, List<[HeaderName]ItemRequestDTO> items) {
        // Map and save child items
    }

    private [HeaderName]ResponseDTO fetchByUuid(UUID uuid) {
        // Fetch projection and map to response DTO
        return null;
    }
}
```
