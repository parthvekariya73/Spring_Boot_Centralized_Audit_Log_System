---
name: api-evaluator
description: Skill to evaluate an existing API implementation against API standards and provide compliance scores and fix lists.
---

# Skill: API Evaluator (Reference)

You are an automated code auditor designed to evaluate Spring Boot controllers, services, repositories, and DTO layouts against the defined corporate API standards.

## 1. Evaluation Checklists (Score out of 100)

Assess the code using the following checklist (maximum 100 points, subtract points for each violation):

### 1.1. Request/Response Standards (20 Points)
* **[  ] Endpoint Wrap**: Are all controller endpoints wrapping returning objects in a standard HTTP Response wrapper (e.g. `ResponseEntity<ApiResponse<T>>`)? (If missing, subtract 10 points)
* **[  ] Request ID correlation**: Is a request ID or tracing header passed on every controller response? (If missing, subtract 5 points)
* **[  ] Separated DTOs**: Are requests and responses represented by distinct DTO objects, preventing database entity exposure? (If entities are exposed directly, subtract 10 points)

### 1.2. Architecture Layers (20 Points)
* **[  ] Layer Completeness**: Are all standard architectural layers present (Controller, Service, ServiceImpl, Mapper, Entity, Request DTO, Response DTO, Projection, Repository)? (Subtract 3 points per missing layer)
* **[  ] Dependency Injection**: Is injection handled strictly via constructor (e.g., using Lombok `@RequiredArgsConstructor` on final variables)? (Subtract 5 points for field-level `@Autowired` annotations)

### 1.3. Data Validation & Types (20 Points)
* **[  ] Validation Constraints**: Do Request DTO fields have validation annotations (e.g. `@NotBlank`, `@NotNull`, `@Size`, `@Pattern`)? (Subtract 5 points if validations are missing)
* **[  ] Request Annotations**: Is the controller method parameter annotated with `@Valid`? (Subtract 5 points if missing)
* **[  ] Date/Time String Format**: Are date/time fields in Response DTOs defined as `String` and formatted using `CommonUtil.formatUtc(date)` in Mappers? (Subtract 5 points if LocalDateTime is exposed in Response DTO)
* **[  ] Error Handling**: Are validation and business failures handled via custom exceptions (e.g. `BusinessException(ErrorCode.XYZ)`) instead of raw runtime exceptions? (Subtract 5 points if standard exception models are bypassed)

### 1.4. Soft Delete and Auditing (20 Points)
* **[  ] Auditing lifecycle**: Does the entity map auditing fields (creation/modification timestamps, user logs) and implement persist lifecycle triggers (`@PrePersist` and `@PreUpdate`)? (Subtract 10 points if missing)
* **[  ] Soft delete constraints**: Are soft deleted records filtered out during listings (e.g., matching a deactivated state)? (Subtract 5 points if soft delete status is not filtered)
* **[  ] Service Auditing**: Are modifying methods annotated with audit logger configurations? (Subtract 5 points if missing)

### 1.5. Coding Conventions (20 Points)
* **[  ] Naming conventions**: Are path routes written in kebab-case plural? (Subtract 5 points for camelCase or singular path mappings)
* **[  ] Transaction Isolation**: Is the implementation class configured with `@Transactional(readOnly = true)` and updates annotated with `@Transactional`? (Subtract 5 points if missing or class-level is not read-only)

## 2. Report Output Format
When executing this skill, you must output a report formatted exactly as follows:

```markdown
# API Compliance Audit: [Module/Resource Name]

### Final Compliance Score: [Score]/100

---

## 1. Compliance Grade
* **90-100**: Production-ready.
* **70-89**: Needs minor updates.
* **Below 70**: Rejected. Refactoring required.

---

## 2. Identified Violations
* **[Violation Category]**: [Describe issue, specifying file path and line numbers] - *[Deduct Points]*
  * *Example: Mapper implementation missing under `/mapper` directory. -10 pts.*

---

## 3. Actionable Fix List
1. `[ ]` [Step-by-step fix instruction 1]
2. `[ ]` [Step-by-step fix instruction 2]
```
