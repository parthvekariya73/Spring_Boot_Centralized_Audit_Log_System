---
name: case-code-layer-generator
description: Skill to generate the standard layers of Java code for Case sub-tab modules (e.g., General Detail, Patient, Product Information) using composite-key lookup patterns, CaseCommonService integration, and projection-based responses.
---

# Skill: Case Code Layer Generator (Reference)

You are a code generation agent designed to generate the standard layers of Java code for any new **Case sub-tab module** in a Spring Boot pharmacovigilance application. Case sub-tabs differ from master CRUD modules — they use composite-key lookup (`caseNumber`), depend on a parent `CaseHeader`, resolve foreign key references via `CaseCommonService`, and return projection-based responses with JOINs.

> **When to use this skill**: Use this when creating a new sub-tab under the Cases module (e.g., General Detail, Patient Information, Product Information, Narrative, Sender Information). Do NOT use this for master CRUD entities — use `code-layer-generator` instead.

---

## 1. Parameters

When generating code, substitute these variables:

* `[package_root_path]`: Root package path (always `com.topiapi.safephv`).
* `[sub_tab_module]`: Sub-tab module path under `cases` (e.g., `general`, `patient`, `product`).
* `[SubTabName]`: Entity name in PascalCase (e.g., `GeneralDetail`, `PatientDetail`, `ProductInformation`).
* `[subTabNameCamel]`: Entity name in camelCase (e.g., `generalDetail`, `patientDetail`, `productInformation`).
* `[db_schema]`: Target database schema (e.g., `cases`, `case_info`).
* `[table_name]`: Database table name (e.g., `case_general_detail`, `patient_information`).
* `[schemaTableConstant]`: `SchemaTables` constant name (e.g., `CASE_GENERAL_DETAIL`, `PATIENT_INFORMATION`).
* `[schemaNameConstant]`: `SchemaName` constant name (e.g., `CASES`, `CASE_INFO`).
* `[db_id_column]`: Primary key column name (e.g., `case_general_detail_id`, `patient_info_id`).
* `[api_path]`: REST API kebab-case path (e.g., `case-general-details`, `patient-information`).
* `[MENU_ENUM]`: `MenuEnum` value for audit logging (e.g., `CASE_GENERAL_DETAIL`, `PATIENT_INFORMATION`).

---

## 2. Trigger Context

Use this skill when:
* The user requests to add a new Case sub-tab module.
* Creating standard CRUD+List+BulkDelete endpoints for a case sub-tab entity.
* The entity depends on a parent `CaseHeader` and resolves master UUIDs to internal IDs.
* The response requires native query projections with JOINs to master tables.

Do NOT use when:
* Creating a simple master CRUD entity (use `code-layer-generator`).
* Creating transactional header-detail modules (use `transaction-pages-generator`).

---

## 3. Directory Structure

All files go under `src/main/java/[package_root_path]/modules/cases/[sub_tab_module]/`:

```
cases/[sub_tab_module]/
├── constant/
│   ├── [SubTabName]Constant.java
│   └── [SubTabName]Statics.java
├── controller/
│   └── [SubTabName]Controller.java
├── dto/
│   ├── request/
│   │   └── [SubTabName]RequestDTO.java
│   └── response/
│       └── [SubTabName]ResponseDTO.java
├── entity/
│   └── [SubTabName]Entity.java
├── mapper/
│   └── [SubTabName]Mapper.java
├── projection/
│   └── [SubTabName]Projection.java
├── repository/
│   └── [SubTabName]Repository.java
└── service/
    ├── [SubTabName]Service.java
    └── impl/
        └── [SubTabName]ServiceImpl.java
```

Additionally, extend the shared services if needed:
* `cases/common/service/CaseCommonService.java` — add resolver method signatures
* `cases/common/service/impl/CaseCommonServiceImpl.java` — add resolver implementations
* `validateCountryStateCity(countryEntity, stateEntity, cityEntity)` — use `CaseCommonService`'s validator for checking state-country and city-state-country hierarchy relationships.

---

## 4. Standard Code Templates

### 4.1. Entity (`[SubTabName]Entity.java`)

```java
package [package_root_path].modules.cases.[sub_tab_module].entity;

import com.topiapi.safephv.common.constants.SchemaName;
import com.topiapi.safephv.common.constants.SchemaTables;
import com.topiapi.safephv.common.util.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

import java.time.LocalDateTime;

@Entity
@Table(name = SchemaTables.[schemaTableConstant], schema = SchemaName.[schemaNameConstant])
@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
public class [SubTabName]Entity extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "[db_id_column]")
    private Long [subTabNameCamel]Id;

    @Column(name = "[db_uuid_column]", nullable = false, unique = true, updatable = false)
    @Generated(event = EventType.INSERT)
    private UUID [subTabNameCame2Uuid]Uuid;

    @Column(name = "case_number", nullable = false)
    private Long caseNumber;

    @Column(name = "case_code", nullable = false, length = 100)
    private String caseCode;

    @Column(name = "case_version", nullable = false)
    private Short caseVersion;

    @Column(name = "is_latest_version", nullable = false)
    @Builder.Default
    private Boolean latestVersion = true;

    // === Add sub-tab specific fields below ===
    // @Column(name = "field_name", nullable = false, length = 200)
    // private String fieldName;
}
```

### 4.2. Request DTO (`[SubTabName]RequestDTO.java`)

> **Rule**: Use a SINGLE Request DTO for both create and update operations. Do NOT create separate create/update DTOs.

```java
package [package_root_path].modules.cases.[sub_tab_module].dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
public class [SubTabName]RequestDTO {

    @NotNull(message = "Case number is required.")
    private String caseNumber;

    // === Add sub-tab specific fields with proper validation annotations ===
    // @NotBlank(message = "Field name is required.")
    // @Size(max = 200, message = "Field name must not exceed 200 characters.")
    // private String fieldName;
    //
    // @NotNull(message = "Reference UUID is required.")
    // private UUID referenceUuid;
}
```

### 4.3. Response DTO (`[SubTabName]ResponseDTO.java`)

> **Rule**: Do NOT expose internal database IDs. Expose UUIDs and resolved master names.

```java
package [package_root_path].modules.cases.[sub_tab_module].dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class [SubTabName]ResponseDTO {

    private Long caseNumber;
    private String caseCode;
    private Short caseVersion;

    // === Add sub-tab specific response fields ===
    // private UUID referenceUuid;
    // private String referenceName;

    private String status;
    private String createdAt;
    private String updatedAt;
}

```

### 4.4. Projection (`[SubTabName]Projection.java`)

```java
package [package_root_path].modules.cases.[sub_tab_module].projection;

import java.time.LocalDateTime;
import java.util.UUID;

public interface [SubTabName]Projection {

    Long getCaseNumber();
    String getCaseCode();
    Short getCaseVersion();

    // === Add getters matching native query SELECT aliases ===
    // UUID getReferenceUuid();
    // String getReferenceName();

    Short getStatus();
    LocalDateTime getCreatedAt();
    LocalDateTime getUpdatedAt();
}
```

### 4.5. Repository (`[SubTabName]Repository.java`)

```java
package [package_root_path].modules.cases.[sub_tab_module].repository;

import [package_root_path].modules.cases.[sub_tab_module].entity.[SubTabName]Entity;
import [package_root_path].modules.cases.[sub_tab_module].projection.[SubTabName]Projection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface [SubTabName]Repository extends JpaRepository<[SubTabName]Entity, Long> {

    /**
     * Find entity by composite case key for internal operations (create/update).
     */
    @Query("""
        SELECT e FROM [SubTabName]Entity e
        WHERE e.caseNumber = :caseNumber
          AND e.caseCode = :caseCode
          AND e.caseVersion = :caseVersion
          AND e.tenantId = :tenantId
          AND e.status NOT IN (9)
        """)
    Optional<[SubTabName]Entity> findByCaseDetails(
        @Param("caseNumber") Long caseNumber,
        @Param("caseCode") String caseCode,
        @Param("caseVersion") Short caseVersion,
        @Param("tenantId") Long tenantId
    );

    /**
     * Find projection with JOINs for response mapping (get by case number).
     * Uses native query to join master tables and resolve UUIDs/names.
     */
    @Query(value = """
        SELECT
            e.[db_id_column]              AS [subTabNameCamel]Id,
            e.case_number                 AS caseNumber,
            e.case_code                   AS caseCode,
            e.case_version                AS caseVersion,
            -- === Add JOINed fields with AS aliases matching Projection getters ===
            e.status                      AS status,
            e.created_at                  AS createdAt,
            e.updated_at                  AS updatedAt
        FROM [db_schema].[table_name] e
        -- === Add JOINs to master tables ===
        -- JOIN master.mst_xxx x ON e.xxx_id = x.xxx_id
        WHERE e.case_number = :caseNumber
          AND e.case_code = :caseCode
          AND e.case_version = :caseVersion
          AND e.tenant_id = :tenantId
          AND e.status NOT IN (9)
        """, nativeQuery = true)
    Optional<[SubTabName]Projection> findProjectionByCaseDetails(
        @Param("caseNumber") Long caseNumber,
        @Param("caseCode") String caseCode,
        @Param("caseVersion") Short caseVersion,
        @Param("tenantId") Long tenantId
    );

    /**
     * Get all records with search and status filter (paginated).
     */
    @Query(value = """
        SELECT
            e.case_number                 AS caseNumber,
            e.case_code                   AS caseCode,
            e.case_version                AS caseVersion,
            -- === Add fields ===
            e.status                      AS status,
            e.created_at                  AS createdAt,
            e.updated_at                  AS updatedAt
        FROM [db_schema].[table_name] e
        WHERE e.deleted_at IS NULL
          AND e.tenant_id = :tenantId
          AND e.status NOT IN (9)
          AND (:statusCode IS NULL OR e.status = :statusCode)
          AND (
                COALESCE(:search, '') = ''
                OR LOWER(e.case_code) LIKE LOWER(CONCAT('%', :search, '%'))
              )
        """,
        countQuery = """
        SELECT COUNT(1)
        FROM [db_schema].[table_name] e
        WHERE e.deleted_at IS NULL
          AND e.tenant_id = :tenantId
          AND e.status NOT IN (9)
          AND (:statusCode IS NULL OR e.status = :statusCode)
          AND (
                COALESCE(:search, '') = ''
                OR LOWER(e.case_code) LIKE LOWER(CONCAT('%', :search, '%'))
              )
        """,
        nativeQuery = true)
    Page<[SubTabName]Projection> findAll[SubTabName](
        @Param("search") String search,
        @Param("statusCode") Short statusCode,
        @Param("tenantId") Long tenantId,
        Pageable pageable
    );

    /**
     * Bulk soft-delete by case numbers.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE [SubTabName]Entity e
        SET e.status = 9,
            e.deletedAt = CURRENT_TIMESTAMP,
            e.deletedBy = :deletedBy
        WHERE e.caseNumber IN :caseNumbers
          AND e.tenantId = :tenantId
        """)
    int bulkDelete[SubTabName](
        @Param("caseNumbers") List<Long> caseNumbers,
        @Param("tenantId") Long tenantId,
        @Param("deletedBy") Long deletedBy
    );
}
```

### 4.6. Mapper (`[SubTabName]Mapper.java`)

> **Rules**:
> 1. NO `Map<String, Object>` — use typed records/classes for resolved reference IDs.
> 2. NO `log.info()` debug statements — logging belongs in the ServiceImpl layer only.
> 3. Use a shared private method to reduce duplication between create and update mapping.
> 4. **Mapper Method Naming Convention**: Always use explicit, module-based method names for mapper operations instead of generic names (`toResponse`, `toEntity`, `updateEntity`). Use `get[SubTabName]ResponseDTO(...)` for projection to response DTO, `get[SubTabName]Entity(...)` for request DTO to new entity, and `set[SubTabName]Entity(...)` for updating an existing entity.

```java
package [package_root_path].modules.cases.[sub_tab_module].mapper;

import com.topiapi.safephv.common.enums.StatusEnum;
import com.topiapi.safephv.common.util.CommonUtil;
import [package_root_path].modules.cases.[sub_tab_module].dto.request.[SubTabName]RequestDTO;
import [package_root_path].modules.cases.[sub_tab_module].dto.response.[SubTabName]ResponseDTO;
import [package_root_path].modules.cases.[sub_tab_module].entity.[SubTabName]Entity;
import [package_root_path].modules.cases.[sub_tab_module].projection.[SubTabName]Projection;
import [package_root_path].modules.cases.[sub_tab_module].service.impl.[SubTabName]ServiceImpl.CaseParsed;
import org.springframework.stereotype.Component;

@Component
public class [SubTabName]Mapper {

    /**
     * Maps native query projection to response DTO.
     */
    public [SubTabName]ResponseDTO get[SubTabName]ResponseDTO([SubTabName]Projection projection) {
        if (projection == null) {
            return null;
        }
        return [SubTabName]ResponseDTO.builder()
                .caseNumber(projection.getCaseNumber())
                .caseCode(projection.getCaseCode())
                .caseVersion(projection.getCaseVersion())
                // === Map sub-tab specific fields ===
                .status(projection.getStatus() != null && StatusEnum.fromCode(projection.getStatus()) != null
                        ? StatusEnum.fromCode(projection.getStatus()).getName()
                        : null)
                .createdAt(CommonUtil.formatUtc(projection.getCreatedAt()))
                .updatedAt(CommonUtil.formatUtc(projection.getUpdatedAt()))
                .build();
    }


    /**
     * Creates a new entity from the request DTO and parsed case info.
     */
    public [SubTabName]Entity get[SubTabName]Entity(
            [SubTabName]RequestDTO request,
            CaseParsed caseParsed,
            boolean isLatestVersion) {

        return [SubTabName]Entity.builder()
                .caseNumber(caseParsed.caseNumber())
                .caseCode(caseParsed.caseCode())
                .caseVersion(caseParsed.caseVersion())
                .latestVersion(isLatestVersion)
                // === Map sub-tab specific fields ===
                // .fieldName(request.getFieldName() != null ? request.getFieldName().trim() : null)
                .build();
    }

    /**
     * Updates an existing entity from the request DTO.
     */
    public void set[SubTabName]Entity(
            [SubTabName]Entity entity,
            [SubTabName]RequestDTO request,
            boolean isLatestVersion) {

        entity.setLatestVersion(isLatestVersion);
        // === Update sub-tab specific fields ===
        // entity.setFieldName(request.getFieldName() != null ? request.getFieldName().trim() : null);
    }
}
```

### 4.7. Constant & Statics

```java
// [SubTabName]Constant.java
package [package_root_path].modules.cases.[sub_tab_module].constant;

public class [SubTabName]Constant {
    public static final String CREATED = "[SubTabName] created successfully.";
    public static final String UPDATED = "[SubTabName] updated successfully.";
    public static final String RETRIEVED = "[SubTabName] fetched successfully.";
    public static final String STATUS_UPDATED = "[SubTabName] status updated successfully.";
    public static final String DELETED_ALL = "[SubTabName]s deleted successfully.";
}
```

```java
// [SubTabName]Statics.java
package [package_root_path].modules.cases.[sub_tab_module].constant;

public class [SubTabName]Statics {

    public static final String EXCEL_MAIN_QUERY = """
            SELECT
                 e.case_number, e.case_code, e.case_version,
                 e.status, e.created_at, e.updated_at
            FROM
                 [db_schema].[table_name] e
            """;

    public static final String[] EXCEL_COLUMN_NAME = {
            "Case Number", "Case Code", "Case Version",
            "Status", "Created At", "Updated At"
    };

    public static final String SHEET_NAME = "[SubTabName]";

    public static final String TENANT_FILTER = " AND e.tenant_id = '%1$s'";
}
```

### 4.8. Service Interface (`[SubTabName]Service.java`)

```java
package [package_root_path].modules.cases.[sub_tab_module].service;

import [package_root_path].modules.cases.[sub_tab_module].dto.request.[SubTabName]RequestDTO;
import [package_root_path].modules.cases.[sub_tab_module].dto.response.[SubTabName]ResponseDTO;
import org.springframework.data.domain.Page;

import java.util.List;
import java.util.Map;

public interface [SubTabName]Service {

    [SubTabName]ResponseDTO create[SubTabName](String caseNumber, [SubTabName]RequestDTO request);

    [SubTabName]ResponseDTO update[SubTabName](String caseNumber, [SubTabName]RequestDTO request);

    Page<[SubTabName]ResponseDTO> getAll[SubTabName](String caseNumber, String search, int page, int size);

    void bulkDelete[SubTabName](String caseNumber, List<UUID> uuids);

    Map<String, Object> generate[SubTabName]ExcelReport();
}
```

### 4.9. Service Implementation (`[SubTabName]ServiceImpl.java`)

> **Rules**:
> 1. Class-level `@Transactional(readOnly = true)` — explicit `@Transactional` on mutating methods.
> 2. Extract case-number parsing into `CaseParsed` record.
> 3. Use typed `ResolvedReferenceIds` record instead of `Map<String, Object>`.
> 4. Add step-by-step numbered comments in public methods.
> 5. Keep public methods small — delegate to private helpers.
> 6. Use `HashMap` if any resolved ID can be `null` (never `Map.of()` with nullable values).
> 7. Use `CaseCommonService` for resolving any master entity UUID → internal ID.
> 8. Proper and perfect naming conventions for all variables, methods, and parameters.

```java
package [package_root_path].modules.cases.[sub_tab_module].service.impl;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;

import com.topiapi.safephv.common.audit.annotation.AuditLog;
import com.topiapi.safephv.common.audit.enums.AuditActionEnum;
import com.topiapi.safephv.common.audit.enums.MenuEnum;
import com.topiapi.safephv.common.exception.ResourceNotFoundException;
import com.topiapi.safephv.common.util.CommonUtil;
import com.topiapi.safephv.common.util.ExcelExport;
import com.topiapi.safephv.common.util.SecurityUtils;
import [package_root_path].modules.cases.common.service.CaseCommonService;
import [package_root_path].modules.cases.repository.CaseHeaderRepository;
import [package_root_path].modules.cases.[sub_tab_module].constant.[SubTabName]Statics;
import [package_root_path].modules.cases.[sub_tab_module].dto.request.[SubTabName]RequestDTO;
import [package_root_path].modules.cases.[sub_tab_module].dto.response.[SubTabName]ResponseDTO;
import [package_root_path].modules.cases.[sub_tab_module].entity.[SubTabName]Entity;
import [package_root_path].modules.cases.[sub_tab_module].mapper.[SubTabName]Mapper;
import [package_root_path].modules.cases.[sub_tab_module].repository.[SubTabName]Repository;
import [package_root_path].modules.cases.[sub_tab_module].service.[SubTabName]Service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class [SubTabName]ServiceImpl implements [SubTabName]Service {

    private final CaseHeaderRepository caseHeaderRepository;
    private final [SubTabName]Repository [subTabNameCamel]Repository;
    private final CaseCommonService caseCommonService;
    private final [SubTabName]Mapper [subTabNameCamel]Mapper;
    private final ExcelExport excelExport;

    // ── Typed Records for Type-Safe Data Transfer ────────────────────────

    /**
     * Holds parsed case number components extracted from the composite case number string.
     */
    public record CaseParsed(Long caseNumber, String caseCode, Short caseVersion) {}

    /**
     * Holds resolved internal database IDs from UUID lookups via CaseCommonService.
     * Add/remove fields based on the sub-tab's master entity references.
     */
    public record ResolvedReferenceIds(
        // === Add resolved ID fields ===
        // long reportTypeId,
        // short firstSenderId,
        // Short amendmentId,       // nullable — use wrapper type
        // String countryCode
    ) {}

    // ── Public API Methods ───────────────────────────────────────────────

    @Override
    @Transactional
    @AuditLog(action = AuditActionEnum.CREATE, menu = MenuEnum.[MENU_ENUM])
    public [SubTabName]ResponseDTO create[SubTabName](String caseNumber, [SubTabName]RequestDTO request) {
        long tenantId = SecurityUtils.getCurrentTenantId();

        // Step 1: Parse composite case number into components
        CaseParsed caseParsed = parseCaseNumber(caseNumber);

        // Step 2: Verify parent case header exists
        verifyCaseHeaderExists(caseParsed.caseNumber(), caseParsed.caseCode(), caseParsed.caseVersion(), tenantId);

        // Step 3: Resolve all UUID references to internal database IDs
        ResolvedReferenceIds resolvedIds = resolveReferenceIds(request, tenantId);

        // Step 4: Map request DTO to entity using mapper
        [SubTabName]Entity entity = [subTabNameCamel]Mapper.toEntity(request, resolvedIds, caseParsed);

        // Step 5: Persist entity
        [SubTabName]Entity savedEntity = [subTabNameCamel]Repository.save(entity);
        log.info("[SubTabName] created. id={}", savedEntity.get[SubTabName]Id());

        // Step 6: Fetch and return response via projection
        return fetchResponseByCaseDetails(caseParsed, tenantId);
    }

    @Override
    @Transactional
    @AuditLog(action = AuditActionEnum.UPDATE, menu = MenuEnum.[MENU_ENUM])
    public [SubTabName]ResponseDTO update[SubTabName](String caseNumber, [SubTabName]RequestDTO request) {
        long tenantId = SecurityUtils.getCurrentTenantId();

        // Step 1: Parse composite case number into components
        CaseParsed caseParsed = parseCaseNumber(caseNumber);

        // Step 2: Verify parent case header exists
        caseCommonService.verifyCaseHeaderExists(caseParsed.caseNumber(), caseParsed.caseCode(), caseParsed.caseVersion(), tenantId);

        // Step 3: Fetch existing entity
        [SubTabName]Entity existingEntity = getEntityByCaseDetails(caseParsed, tenantId);

        // Step 4: Resolve all UUID references to internal database IDs
        ResolvedReferenceIds resolvedIds = resolveReferenceIds(request, tenantId);

        // Step 5: Update entity fields via mapper
        [subTabNameCamel]Mapper.updateEntity(existingEntity, request, resolvedIds);

        // Step 6: Persist updated entity
        [subTabNameCamel]Repository.save(existingEntity);
        log.info("[SubTabName] updated. id={}", existingEntity.get[SubTabName]Id());

        // Step 7: Fetch and return response via projection
        return fetchResponseByCaseDetails(caseParsed, tenantId);
    }

    @Override
    public Page<[SubTabName]ResponseDTO> getAll[SubTabName](String caseNumber, String search, int page, int size) {
        long tenantId = SecurityUtils.getCurrentTenantId();

        // Step 1: Build pageable from parameters
        Pageable pageable = CommonUtil.getPageable(page, size, Sort.Direction.DESC, "created_at");

        // Step 2: Parse composite case number into components
        CaseParsed caseParsed = parseCaseNumber(caseNumber);

        // Step 3: Query repository and map to response DTOs
        return [subTabNameCamel]Repository
                .findAll[SubTabName](search, caseParsed.caseNumber(), caseParsed.caseCode(), caseParsed.caseVersion(), tenantId, pageable)
                .map([subTabNameCamel]Mapper::toResponse);
    }

    @Override
    @Transactional
    @AuditLog(action = AuditActionEnum.DELETE, menu = MenuEnum.[MENU_ENUM])
    public void bulkDelete[SubTabName](String caseNumber, List<UUID> uuids) {
        if (!CollectionUtils.isEmpty(uuids)) {
            long tenantId = SecurityUtils.getCurrentTenantId();

            // Step 1: Parse composite case number into components
            CaseParsed caseParsed = parseCaseNumber(caseNumber);

            // Step 2: Execute bulk soft-delete by case details and UUIDs
            int deletedRows = [subTabNameCamel]Repository.bulkDelete[SubTabName]ByCaseDetailsAndUuids(
                    caseParsed.caseNumber(), caseParsed.caseCode(), caseParsed.caseVersion(),
                    uuids, tenantId, SecurityUtils.getCurrentUserId());
            log.info("[SubTabName] bulk delete: {} row(s) affected for caseNumber={}.", deletedRows, caseNumber);
        }
    }

    @Override
    @AuditLog(action = AuditActionEnum.EXPORT, menu = MenuEnum.[MENU_ENUM])
    public Map<String, Object> generate[SubTabName]ExcelReport() {
        HashMap<String, Object> parameterMap = new HashMap<>();
        HashMap<String, Object> responseMap = new HashMap<>();
        try {
            excelExport.usingQuery(
                    [SubTabName]Statics.EXCEL_COLUMN_NAME,
                    buildExcelQuery(),
                    responseMap,
                    [SubTabName]Statics.SHEET_NAME,
                    parameterMap);
        } catch (Exception e) {
            log.error("[SubTabName] excel export failed.", e);
            throw new RuntimeException(e);
        }
        return parameterMap;
    }

    // ── Private Helper Methods ───────────────────────────────────────────

    /**
     * Parses a composite case number string (e.g., "12345_ABC_1") into its components.
     *
     * @param caseNumber composite case number string in format "number_code_version"
     * @return CaseParsed record containing parsed caseNumber, caseCode, caseVersion
     */
    private CaseParsed parseCaseNumber(String caseNumber) {
        String[] caseInfo = CommonUtil.getCaseDetails(caseNumber);
        return new CaseParsed(
                CommonUtil.getLongCaseNumber(caseInfo[0]),
                caseInfo[1],
                CommonUtil.getCaseVersion(caseInfo[2]));
    }

    /**
     * Verifies the parent CaseHeader exists.
     *
     * @param caseNumber  parsed case number
     * @param caseCode    parsed case code
     * @param caseVersion parsed case version
     * @param tenantId    current tenant ID
     * @throws ResourceNotFoundException if case header does not exist
     */
    private void verifyCaseHeaderExists(Long caseNumber, String caseCode, Short caseVersion, long tenantId) {
        caseHeaderRepository
                .findByCaseDetails(caseNumber, caseCode, caseVersion, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Case Header"));
    }

    /**
     * Resolves UUID references from the request DTO to internal database IDs
     * using CaseCommonService.
     *
     * @param request  the request DTO containing UUID references
     * @param tenantId current tenant ID
     * @return ResolvedReferenceIds record with all resolved internal IDs
     */
    private ResolvedReferenceIds resolveReferenceIds([SubTabName]RequestDTO request, long tenantId) {
        // === Resolve each UUID reference via CaseCommonService ===
        // Example:
        // long reportTypeId = caseCommonService
        //         .getMstReportTypeEntity(request.getReportTypeUuid(), tenantId)
        //         .getCaseReportTypeId();
        //
        // short firstSenderId = caseCommonService
        //         .getMstFirstSenderEntity(request.getFirstSenderUuid(), tenantId)
        //         .getFirstSenderId();
        //
        // Short amendmentId = null;
        // if (request.getReportNullificationAmendmentUuid() != null) {
        //     amendmentId = caseCommonService
        //             .getMstAmendmentFollowupEntity(request.getReportNullificationAmendmentUuid(), tenantId)
        //             .getAmendmentFollowupId();
        // }
        //
        // String countryCode = caseCommonService
        //         .getCountryEntity(request.getCountryUuid(), tenantId)
        //         .getCountryCode();

        return new ResolvedReferenceIds(/* resolved fields */);
    }

    /**
     * Fetches the entity by case details for update operations.
     *
     * @param caseParsed parsed case info
     * @param tenantId   current tenant ID
     * @return the existing entity
     * @throws ResourceNotFoundException if entity does not exist
     */
    private [SubTabName]Entity getEntityByCaseDetails(CaseParsed caseParsed, long tenantId) {
        return [subTabNameCamel]Repository
                .findByCaseDetails(caseParsed.caseNumber(), caseParsed.caseCode(), caseParsed.caseVersion(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("[SubTabName]"));
    }

    /**
     * Fetches the response DTO via native query projection.
     *
     * @param caseParsed parsed case info
     * @param tenantId   current tenant ID
     * @return response DTO mapped from projection
     * @throws ResourceNotFoundException if record not found
     */
    private [SubTabName]ResponseDTO fetchResponseByCaseDetails(CaseParsed caseParsed, long tenantId) {
        return [subTabNameCamel]Repository
                .findProjectionByCaseDetails(caseParsed.caseNumber(), caseParsed.caseCode(), caseParsed.caseVersion(), tenantId)
                .map([subTabNameCamel]Mapper::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("[SubTabName]"));
    }

    /**
     * Builds the SQL query string for Excel export.
     */
    private String buildExcelQuery() {
        StringBuilder query = new StringBuilder([SubTabName]Statics.EXCEL_MAIN_QUERY);
        query.append(" WHERE e.status <> 9 ");
        Long tenantId = SecurityUtils.getCurrentTenantId();
        query.append(String.format([SubTabName]Statics.TENANT_FILTER, tenantId));
        return query.toString();
    }
}
```

### 4.10. Controller (`[SubTabName]Controller.java`)

> **Rules**:
> 1. `caseNumber` must be a `@PathVariable` in POST, PUT, and GET methods.
> 2. Field naming must match the service type name (e.g., `[subTabNameCamel]Service`).
> 3. All 5 APIs: POST, PUT, GET, GET ALL, BULK DELETE.

```java
package [package_root_path].modules.cases.[sub_tab_module].controller;

import com.topiapi.safephv.common.constants.ApiPaths;
import com.topiapi.safephv.common.enums.StatusEnum;
import com.topiapi.safephv.common.response.ApiResponse;
import com.topiapi.safephv.common.response.Meta;
import com.topiapi.safephv.common.util.CommonConstants;
import com.topiapi.safephv.common.util.CommonUtil;
import com.topiapi.safephv.common.util.ExcelGenerate;
import [package_root_path].modules.cases.[sub_tab_module].constant.[SubTabName]Constant;
import [package_root_path].modules.cases.[sub_tab_module].dto.request.[SubTabName]RequestDTO;
import [package_root_path].modules.cases.[sub_tab_module].dto.response.[SubTabName]ResponseDTO;
import [package_root_path].modules.cases.[sub_tab_module].service.[SubTabName]Service;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping(ApiPaths.V1 + "/[api_path]")
@Tag(name = "[SubTabName] APIs", description = "Case [SubTabName] Management APIs.")
public class [SubTabName]Controller {

    private final [SubTabName]Service [subTabNameCamel]Service;

    @PostMapping("/{caseNumber}")
    @Operation(summary = "Create [SubTabName].")
    public ResponseEntity<ApiResponse<[SubTabName]ResponseDTO>> create[SubTabName](
            @PathVariable String caseNumber,
            @Valid @RequestBody [SubTabName]RequestDTO request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        [SubTabName]Constant.CREATED,
                        [subTabNameCamel]Service.create[SubTabName](caseNumber, request),
                        CommonUtil.getRequestId(httpRequest)
                ));
    }

    @PutMapping("/{caseNumber}")
    @Operation(summary = "Update [SubTabName].")
    public ResponseEntity<ApiResponse<[SubTabName]ResponseDTO>> update[SubTabName](
            @PathVariable String caseNumber,
            @Valid @RequestBody [SubTabName]RequestDTO request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.success(
                [SubTabName]Constant.UPDATED,
                [subTabNameCamel]Service.update[SubTabName](caseNumber, request),
                CommonUtil.getRequestId(httpRequest)
        ));
    }

    @GetMapping("/{caseNumber}")
    @Operation(summary = "Get [SubTabName] by Case Number.")
    public ResponseEntity<ApiResponse<[SubTabName]ResponseDTO>> get[SubTabName](
            @PathVariable String caseNumber,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.success(
                [SubTabName]Constant.RETRIEVED,
                [subTabNameCamel]Service.get[SubTabName](caseNumber),
                CommonUtil.getRequestId(httpRequest)
        ));
    }

    @GetMapping("/{caseNumber}")
    @Operation(summary = "Get All [SubTabName]s.")
    public ResponseEntity<ApiResponse<List<[SubTabName]ResponseDTO>>> getAll[SubTabName](
            @PathVariable String caseNumber,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size,
            HttpServletRequest httpRequest) {
        Page<[SubTabName]ResponseDTO> pageResult = [subTabNameCamel]Service.getAll[SubTabName](caseNumber, search, page, size);
        return ResponseEntity.ok(ApiResponse.success(
                [SubTabName]Constant.RETRIEVED,
                pageResult.getContent(),
                CommonUtil.getMetaData(pageResult),
                CommonUtil.getRequestId(httpRequest)
        ));
    }

    @DeleteMapping("/{caseNumber}")
    @Operation(summary = "Bulk Delete [SubTabName]s by Case Number and UUIDs.")
    public ResponseEntity<ApiResponse<Void>> bulkDelete[SubTabName](
            @PathVariable String caseNumber,
            @Valid @RequestBody BulkDeleteRequest bulkDeleteRequest,
            HttpServletRequest httpRequest) {
        [subTabNameCamel]Service.bulkDelete[SubTabName](caseNumber, bulkDeleteRequest.getUuids());
        return ResponseEntity.ok(ApiResponse.success(
                [SubTabName]Constant.DELETED_ALL,
                CommonUtil.getRequestId(httpRequest)
        ));
    }

    @PostMapping("/excel-export")
    @Operation(summary = "Export [SubTabName]s to Excel.")
    public void generate[SubTabName]ExcelReport(HttpServletResponse httpServletResponse) {
        Map<String, Object> excelDataMap = [subTabNameCamel]Service.generate[SubTabName]ExcelReport();
        ExcelGenerate.generateExcel(excelDataMap, httpServletResponse, CommonConstants.EXCEl_DATA, "[SubTabName]");
    }
}
```

---

## 5. CaseCommonService Extension Template

When a new sub-tab requires resolving master UUIDs to internal IDs, extend the shared `CaseCommonService`:

### 5.1. Add Method to Interface (`CaseCommonService.java`)

```java
// Add to: cases/common/service/CaseCommonService.java

[MasterEntityType] get[MasterEntityName](UUID [masterEntityCamel]Uuid, long tenantId);
```

### 5.2. Add Implementation (`CaseCommonServiceImpl.java`)

```java
// Add to: cases/common/service/impl/CaseCommonServiceImpl.java

// Inject the repository:
private final [MasterEntity]Repository [masterEntityCamel]Repository;

@Override
public [MasterEntityType] get[MasterEntityName](UUID [masterEntityCamel]Uuid, long tenantId) {
    return [masterEntityCamel]Repository.findActiveByUuid([masterEntityCamel]Uuid, tenantId)
            .orElseThrow(() -> new ResourceNotFoundException("[MasterEntityName]"));
}
```

### 5.3. Add Repository (`cases/common/repository/[MasterEntity]Repository.java`)

```java
@Repository
public interface [MasterEntity]Repository extends JpaRepository<[MasterEntityType], [IdType]> {

    @Query("""
        SELECT e FROM [MasterEntityType] e
        WHERE e.[uuidFieldName] = :uuid
          AND e.tenantId = :tenantId
          AND e.status = 1
          AND e.deletedAt IS NULL
        """)
    Optional<[MasterEntityType]> findActiveByUuid(
        @Param("uuid") UUID uuid,
        @Param("tenantId") Long tenantId
    );
}
```

---

## 6. Coding Standards Checklist (Mandatory)

Every generated file MUST comply with these rules:

| # | Rule | Severity |
|---|------|----------|
| 1 | **No `Map<String, Object>` for ID resolution** — always use typed `record` classes (`ResolvedReferenceIds`, `CaseParsed`). | 🔴 Critical |
| 2 | **No debug `log.info()` in Mapper** — logging belongs in ServiceImpl only. | 🔴 High |
| 3 | **Single DTO** for create and update — never create separate `CreateRequest` / `UpdateRequest`. | 🔴 High |
| 4 | **Class-level `@Transactional(readOnly = true)`** on ServiceImpl — explicit `@Transactional` on mutating methods. | 🔴 High |
| 5 | **Consistent naming** — no redundant "case" prefix on field names. Variable names must exactly match their type in camelCase (e.g., `GeneralDetailService` → `generalDetailService`, not `caseGeneralDetailService`). | 🔴 High |
| 6 | **`caseNumber` as `@PathVariable`** — all POST, PUT, GET endpoints receive `caseNumber` from the URL path, never from the request body for identification. | 🔴 High |
| 7 | **Space after every comma** in parameter lists, method calls, and type arguments. | 🟡 Medium |
| 8 | **4-space indentation** consistently — no tab characters, no mixed indentation. | 🟡 Medium |
| 9 | **Step-by-step numbered comments** in all public ServiceImpl methods (e.g., `// Step 1: Parse...`). | 🟡 Medium |
| 10 | **`@Repository` annotation** on all repository interfaces. | 🟢 Low |
| 11 | **Verify `CaseHeader` exists** via `caseCommonService.verifyCaseHeaderExists(...)` before any create/update. | 🔴 High |
| 12 | **Use `CaseCommonService`** for resolving any master entity UUID → internal ID. Never inject master repositories directly into sub-tab ServiceImpl. | 🔴 High |
| 13 | **Never use `Map.of()` with nullable values** — use `HashMap` or typed records. `Map.of()` throws `NullPointerException` on null values. | 🔴 Critical |
| 14 | **Extract case-number parsing** — always use a `parseCaseNumber()` helper method returning `CaseParsed` record. Never duplicate parsing logic across methods. | 🟡 Medium |
| 15 | **Status checks in Repository `@Query`** — always use `status NOT IN (9)` or `status IN (...)` for status filtering. Never use `<> 9` or `= 9`. | 🔴 High |
| 16 | **Use `CommonUtility` & `CommonUtil` & `CaseCommonService`** — use `CommonUtility.validateNullEmptyTrim(str)` for trimming strings safely in Mappers instead of manual ternary operations, `CommonUtil` for case details parsing and pagination, and `CaseCommonService` for master lookups. | 🔴 High |
| 17 | **Register every new master table reference via `CaseCommonService`** — When a new sub-tab references a new master table (e.g., `mst_qualification`), create its Entity + Repository under `cases/common/`, add the lookup method to `CaseCommonService` interface and `CaseCommonServiceImpl`, then call it from the sub-tab ServiceImpl via `caseCommonService`. Never directly inject a master repository into a sub-tab ServiceImpl. | 🔴 Critical |
| 18 | **Separate native queries into a QueryConstant interface** — Extract large native SQL queries (SELECT columns, LEFT JOINs, WHERE filters, count queries) into a dedicated `[SubTabName]QueryConstant` interface (e.g., `CaseReporterDetailQueryConstant`, patterned after `StudyQueryConstant`) and reference them in `@Query(value = ..., countQuery = ...)` annotations inside the repository. | 🔴 High |

---

## 7. Most Important Rules

1. **Do NOT create different DTOs for create and update** — use a single `[SubTabName]RequestDTO`.
2. **Every variable, function, parameter, and argument** must follow proper and perfect camelCase naming convention.
3. **Use `CommonUtility`, `CommonUtil`, and `CaseCommonService`** — always use `CommonUtility.validateNullEmptyTrim(...)` in Mappers, `CommonUtil.getCaseDetails(...)` / `CommonUtil.getPageable(...)` for utilities, and `CaseCommonService` for all master entity lookups.
4. **Keep ServiceImpl methods small and clean** — delegate to well-named private helper methods.
5. **Add step-by-step numbered comments** (Step 1, Step 2, etc.) in every public ServiceImpl method.
6. **Use typed records** (`CaseParsed`, `ResolvedReferenceIds`) — never raw `Map<String, Object>`.
7. **New master FK in sub-tab → always wire through CaseCommonService** — Create the entity + repo under `cases/common/`, expose a getter in `CaseCommonService` + `CaseCommonServiceImpl`, then use `caseCommonService.getXxx(uuid, tenantId)` in the sub-tab ServiceImpl. Never call a master repository directly.
8. **Separate native queries into `[SubTabName]QueryConstant`** — Always extract native SELECT, JOIN, and WHERE clauses into a `QueryConstant` interface (e.g., `CaseReporterDetailQueryConstant`) to share common query parts between GET (by UUID) and GET ALL (paginated).
