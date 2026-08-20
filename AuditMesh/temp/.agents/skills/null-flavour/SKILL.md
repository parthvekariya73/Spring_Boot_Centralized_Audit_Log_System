---
name: null-flavour
description: Skill to handle clinical NullFlavour logic and mapping across Request DTO, Entity, Projection, Response DTO, Service, and Mapper layers.
---

# Skill: NullFlavour Logic and Usage

You are an agent specializing in implementing and managing clinical NullFlavour logic within the application. In clinical and pharmacovigilance domains (such as HL7 and E2B standards), NullFlavour is used to indicate why a data field is missing or not provided (e.g., `UNK` for Unknown, `NA` for Not Applicable, `NI` for No Information).

---

## 1. Reference Files
Always refer to the existing implementations for guidance:
- **NullFlavour POJO**: [NullFlavour.java](file:///c:/024_topia_user/parth_vekariya/projects/company_workspace/backend_workspace/safephv_backend/Safephv-Commercial-API-Backend/src/main/java/com/topiapi/safephv/common/response/NullFlavour.java)
- **NullFlavour Utility Methods**: [CommonUtility.java](file:///c:/024_topia_user/parth_vekariya/projects/company_workspace/backend_workspace/safephv_backend/Safephv-Commercial-API-Backend/src/main/java/com/topiapi/safephv/common/util/CommonUtility.java)
- **Type Conversions**: [CommonUtil.java](file:///c:/024_topia_user/parth_vekariya/projects/company_workspace/backend_workspace/safephv_backend/Safephv-Commercial-API-Backend/src/main/java/com/topiapi/safephv/common/util/CommonUtil.java)
- **Constants**: [CommonConstants.java](file:///c:/024_topia_user/parth_vekariya/projects/company_workspace/backend_workspace/safephv_backend/Safephv-Commercial-API-Backend/src/main/java/com/topiapi/safephv/common/util/CommonConstants.java)
- **Example Mapper**: [StudyMapper.java](file:///c:/024_topia_user/parth_vekariya/projects/company_workspace/backend_workspace/safephv_backend/Safephv-Commercial-API-Backend/src/main/java/com/topiapi/safephv/modules/masters/study/mapper/StudyMapper.java)

---

## 2. Standard NullFlavour Values
The application defines standard NullFlavour strings in [CommonConstants.java](file:///c:/024_topia_user/parth_vekariya/projects/company_workspace/backend_workspace/safephv_backend/Safephv-Commercial-API-Backend/src/main/java/com/topiapi/safephv/common/util/CommonConstants.java):
* `UNK` / `UNKNOWN`
* `PRIVACY`
* `MSK` (Masked)
* `ASKU` (Asked but unknown)
* `NASK` (Not asked)
* `NA` (Not applicable)
* `NI` (No information)
* `NINF` (Negative infinity)
* `PINF` (Positive infinity)

These are accessible via `CommonUtility.NULL_FLAVOUR_SET`.

---

## 3. Implementation Patterns by Architecture Layer

### 3.1. Request DTO
All fields supporting NullFlavour must be defined as `String` in request objects, even if the target database type is numeric (Long/Integer), Boolean, or Date/Time. This allows clients to submit either the actual value or a NullFlavour code.

```java
public class ExampleRequest {
    private String projectId;        // String field (e.g., "PRJ-101" or NullFlavour "UNK")
    private String centerUuid;       // Lookup field (e.g., UUID string or NullFlavour "NI")
    private String week;             // Numeric field (e.g., "12" or NullFlavour "NA")
    private String expeditedReport;  // Boolean field (e.g., "true", "false", or NullFlavour "ASKU")
    private String unblindingDate;   // Date field (e.g., "2026-07-29" or NullFlavour "UNK")
}
```

### 3.2. Entity
For every field supporting NullFlavour, the database table and JPA Entity must define two columns:
1. The **value** column (stores the parsed value or fallback).
2. The **NF code** column (length 10, stores the NullFlavour value when present).

```java
public class ExampleEntity extends BaseEntity {
    @Column(name = "project_id", length = 64)
    private String projectId;

    @Column(name = "project_id_nf", length = 10)
    private String projectIdNf;

    @Column(name = "week")
    private Integer week;

    @Column(name = "week_nf", length = 10)
    private String weekNf;
}
```

### 3.3. Service Layer Lookup & Validation
When translating lookup UUIDs from the request to database internal primary keys, check whether the input matches a NullFlavour first. **Do not perform a database lookup for NullFlavour codes**, as this will fail validation and throw a `ResourceNotFoundException`.

```java
Long cityId = 0L;
if (CommonUtility.validateNullAndEmpty(request.getCenterUuid())
        && !CommonUtility.NULL_FLAVOUR_SET.contains(request.getCenterUuid().trim().toUpperCase())) {
    cityId = caseCommonService.getCityEntity(UUID.fromString(request.getCenterUuid()), tenantId).getCityId();
}
```

### 3.4. Mapper (Request -> Entity)
Use `CommonUtility.setNullFlavourorValue(inputField)` to separate the actual value and the NullFlavour value.

```java
// 1. Separate value and NullFlavour
NullFlavour projectNf = CommonUtility.setNullFlavourorValue(request.getProjectId());
NullFlavour weekNf = CommonUtility.setNullFlavourorValue(request.getWeek());
NullFlavour unblindingDateNf = CommonUtility.setNullFlavourorValue(request.getUnblindingDate());

// 2. Set fields using CommonUtil parsing functions
return ExampleEntity.builder()
        .projectId(CommonUtil.getObjectToString(projectNf.getObject()))
        .projectIdNf(projectNf.getNfValue())
        
        .week(CommonUtil.getStringToInteger(weekNf.getObject()))
        .weekNf(weekNf.getNfValue())
        
        .unblindingDate(CommonUtil.getObjectToLocalDate(unblindingDateNf.getObject()))
        .unblindingDateNf(unblindingDateNf.getNfValue())
        .build();
```

> [!IMPORTANT]
> If a value is a NullFlavour, `nf.getObject()` is `null`. The utility parsers behave as follows:
> - `CommonUtil.getObjectToString(null)` returns the literal string `"null"`.
> - `CommonUtil.getObjectToBoolean(null)` returns `false`.
> - Note: For primitives or numbers (e.g. `Long` or `Integer`), ensure you avoid passing `null` directly to parser methods if they can throw a `NumberFormatException`, or ensure lookup defaults (like `0L` or `null`) are applied.

### 3.5. Mapper (Projection/Entity -> Response DTO)
When converting a projection or entity back to the API response, combine the value and NF code back into a single String field using `CommonUtility.setNullFlavourValue(value, nfValue)`.

```java
return ExampleResponse.builder()
        .projectId(CommonUtility.setNullFlavourValue(projection.getProjectId(), projection.getProjectIdNf()))
        .week(CommonUtility.setNullFlavourValue(projection.getWeek(), projection.getWeekNf()))
        .unblindingDate(CommonUtility.setNullFlavourValue(projection.getUnblindingDate(), projection.getUnblindingDateNf()))
        .createdAt(CommonUtil.formatUtc(projection.getCreatedAt()))
        .updatedAt(CommonUtil.formatUtc(projection.getUpdatedAt()))
        .build();
```
*(This returns the actual value if valid and present, otherwise it returns the NullFlavour string. For standard date/time fields like `createdAt` and `updatedAt`, format them using `CommonUtil.formatUtc(date)` at response time)*.

