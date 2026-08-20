---
name: code-layer-generator
description: Skill to generate the standard layers of Java code (Controller, Service, ServiceImpl, Mapper, Entity, Request DTO, Response DTO, and Repository) using parameterized project templates.
---

# Skill: Code Layer Generator (Reference)

You are a code generation agent designed to generate the standard layers of Java code for any new business model or database resource in a Spring Boot application following the company conventions.

## 1. Parameters
When generating code, substitute these variables:
* `[package_root_path]`: Root package path of the application (e.g. `com.topiapi.safephv`).
* `[module_name]`: Module or sub-folder name (e.g. `masters.product`, `caseInfo.general`).
* `[db_schema]`: Target database schema (e.g. `master`, `cases`).
* `[table_name]`: Database table name (e.g. `mst_product_group`).
* `[EntityName]`: Entity name in PascalCase (e.g. `ProductGroup`).
* `[entity_name_camel]`: Entity name in camelCase (e.g. `productGroup`).
* `[db_id_column]`: Database ID primary key column name (e.g. `product_group_id`).
* `[db_uuid_column]`: Database UUID unique column name (e.g. `product_group_uuid`).

---

## 2. Standard Code Templates

### 2.1. Entity (`[EntityName]Entity.java`)
```java
package [package_root_path].modules.[module_name].entity;

import com.topiapi.safephv.common.constants.SchemaName;
import com.topiapi.safephv.common.constants.SchemaTables;
import com.topiapi.safephv.common.util.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;
import java.util.UUID;

@Entity
@Table(name = "[table_name]/[ConstantSchemaTableName]", schema = "[db_schema]")
@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
public class [EntityName]Entity extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "[db_id_column]")
    private Long id;

    @Column(name = "[db_uuid_column]", nullable = false, unique = true, updatable = false)
    @Generated(event = EventType.INSERT)
    private UUID uuid;

    @Column(name = "name", nullable = false, length = 200)
    private String name;
}
```

### 2.2. Request DTO (`[EntityName]Request.java`)
```java
package [package_root_path].modules.[module_name].request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
@Schema(description = "Request representation for [EntityName].")
public class [EntityName]Request {

    @NotBlank(message = "[EntityName] name is required.")
    @Size(max = 200, message = "[EntityName] name must not exceed 200 characters.")
    private String name;
}
```

### 2.3. Response DTO (`[EntityName]Response.java`)
```java
package [package_root_path].modules.[module_name].response;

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
public class [EntityName]Response {

    private UUID uuid;
    private String name;
    private String status;
    private String createdAt;
    private String updatedAt;
}
```

### 2.4. Repository (`[EntityName]Repository.java`)
```java
package [package_root_path].modules.[module_name].repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import [package_root_path].modules.[module_name].entity.[EntityName]Entity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface [EntityName]Repository extends JpaRepository<[EntityName]Entity, Long> {

    @Query("""
        SELECT e FROM [EntityName]Entity e
        WHERE e.uuid = :uuid
          AND e.tenantId = :tenantId
          AND e.status NOT IN(9)
          AND e.deletedAt IS NULL
        """)
    Optional<[EntityName]Entity> findByUuid(@Param("uuid") UUID uuid, @Param("tenantId") Long tenantId);

    @Query("""
        SELECT e FROM [EntityName]Entity e
        WHERE LOWER(e.name) = LOWER(:name)
          AND e.tenantId = :tenantId
          AND e.status NOT IN(9)
          AND e.deletedAt IS NULL
        """)
    Optional<[EntityName]Entity> findByName(@Param("name") String name, @Param("tenantId") Long tenantId);

    @Query("""
        SELECT e FROM [EntityName]Entity e
        WHERE e.tenantId = :tenantId
          AND e.status NOT IN(9)
          AND e.deletedAt IS NULL
          AND (:statusCode IS NULL OR e.status = :statusCode)
          AND (
                COALESCE(:search, '') = ''
                OR LOWER(e.name) LIKE LOWER(CONCAT('%', :search, '%'))
              )
        """)
    Page<[EntityName]Entity> findAll[EntityName](
            @Param("search") String search,
            @Param("statusCode") Short statusCode,
            @Param("tenantId") Long tenantId,
            Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE [EntityName]Entity e
        SET e.status = 9,
            e.deletedAt = CURRENT_TIMESTAMP,
            e.deletedBy = :deletedBy
        WHERE e.uuid IN :uuids
          AND e.tenantId = :tenantId
    """)
    int deleteBulk[EntityName](
            @Param("uuids") List<UUID> uuids,
            @Param("tenantId") Long tenantId,
            @Param("deletedBy") Long deletedBy);
}
```

### 2.5. Mapper Component (`[EntityName]Mapper.java`)
```java
package [package_root_path].modules.[module_name].mapper;

import org.springframework.stereotype.Component;
import com.topiapi.safephv.common.enums.StatusEnum;
import com.topiapi.safephv.common.util.CommonUtil;
import [package_root_path].modules.[module_name].entity.[EntityName]Entity;
import [package_root_path].modules.[module_name].response.[EntityName]Response;

@Component
public class [EntityName]Mapper {

    public [EntityName]Response get[EntityName]ResponseFromEntity([EntityName]Entity entity) {
        if (entity == null) {
            return null;
        }
        return [EntityName]Response.builder()
                .uuid(entity.getUuid())
                .name(entity.getName())
                .status(StatusEnum.fromCode(entity.getStatus()).getName())
                .createdAt(CommonUtil.formatUtc(entity.getCreatedAt()))
                .updatedAt(CommonUtil.formatUtc(entity.getUpdatedAt()))
                .build();
    }
}

```

### 2.6. Constants & Statics (`[EntityName]Constant.java` & `[EntityName]Statics.java`)
```java
// [EntityName]Constant.java
package [package_root_path].modules.[module_name].constant;

public class [EntityName]Constant {
    public static final String CREATED = "[EntityName] created successfully.";
    public static final String UPDATED = "[EntityName] updated successfully.";
    public static final String RETRIEVED = "[EntityName] fetched successfully.";
    public static final String STATUS_UPDATED = "[EntityName] status updated successfully.";
    public static final String DELETED_ALL = "[EntityName]s deleted successfully.";
}

// [EntityName]Statics.java
package [package_root_path].modules.[module_name].statics;

public class [EntityName]Statics {
    public static final String EXCEL_MAIN_QUERY = "SELECT name, status, created_at, updated_at FROM [db_schema].[table_name]";
    public static final String[] EXCEL_COLUMN_NAME = { "Name", "Status", "Created At", "Updated At" };
    public static final String SHEET_NAME = "[EntityName]";
    public static final String TENANT_FILTER = " AND tenant_id = '%1$s'";
}
```

### 2.7. Service Interface (`[EntityName]Service.java`)
```java
package [package_root_path].modules.[module_name].service;

import org.springframework.data.domain.Page;
import [package_root_path].modules.[module_name].request.[EntityName]Request;
import [package_root_path].modules.[module_name].response.[EntityName]Response;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface [EntityName]Service {

    [EntityName]Response create[EntityName]([EntityName]Request request);

    [EntityName]Response update[EntityName](UUID uuid, [EntityName]Request request);

    [EntityName]Response get[EntityName]ByUuid(UUID uuid);

    void activeInactive[EntityName]Status(UUID uuid, String status);

    void deleteBulk[EntityName]sStatus(List<UUID> uuids);

    Page<[EntityName]Response> getAll[EntityName](int page, int size, String search, String status);

    Map<String, Object> generate[EntityName]ExcelReport();
}
```

### 2.8. Service Implementation (`[EntityName]ServiceImpl.java`)
```java
package [package_root_path].modules.[module_name].service.impl;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;
import com.topiapi.safephv.common.audit.annotation.AuditLog;
import com.topiapi.safephv.common.audit.enums.AuditActionEnum;
import com.topiapi.safephv.common.audit.enums.MenuEnum;
import com.topiapi.safephv.common.enums.StatusEnum;
import com.topiapi.safephv.common.exception.ResourceNotFoundException;
import com.topiapi.safephv.common.util.CommonUtil;
import com.topiapi.safephv.common.util.ExcelExport;
import com.topiapi.safephv.common.util.SecurityUtils;
import [package_root_path].modules.[module_name].entity.[EntityName]Entity;
import [package_root_path].modules.[module_name].mapper.[EntityName]Mapper;
import [package_root_path].modules.[module_name].repository.[EntityName]Repository;
import [package_root_path].modules.[module_name].request.[EntityName]Request;
import [package_root_path].modules.[module_name].response.[EntityName]Response;
import [package_root_path].modules.[module_name].service.[EntityName]Service;
import [package_root_path].modules.[module_name].statics.[EntityName]Statics;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class [EntityName]ServiceImpl implements [EntityName]Service {

    private final [EntityName]Repository repository;
    private final [EntityName]Mapper mapper;
    private final ExcelExport excelExport;

    @Override
    @Transactional
    @AuditLog(action = AuditActionEnum.CREATE, menu = MenuEnum.[MENU_VAL])
    public [EntityName]Response create[EntityName]([EntityName]Request request) {
        long tenantId = SecurityUtils.getCurrentTenantId();
        [EntityName]Entity entity = // mapper create function for requestDto to map with entity and also any dropdown id need 
        [EntityName]Entity saved = repository.save(entity);
        log.info("[EntityName] created. uuid={}", saved.getUuid());
        return mapper.get[EntityName]ResponseFromEntity(saved);
    }

    @Override
    @Transactional
    @AuditLog(action = AuditActionEnum.UPDATE, menu = MenuEnum.[MENU_VAL])
    public [EntityName]Response update[EntityName](UUID uuid, [EntityName]Request request) {
        long tenantId = SecurityUtils.getCurrentTenantId();
        [EntityName]Entity entity = getEntity(uuid, tenantId);
        entity.setName(request.getName().trim());
        [EntityName]Entity updated = repository.save(entity);
        log.info("[EntityName] updated. uuid={}", uuid);
        return mapper.get[EntityName]ResponseFromEntity(updated);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<[EntityName]Response> getAll[EntityName](int page, int size, String search, String status) {
        Pageable pageable = CommonUtil.getPageable(page, size, Sort.Direction.DESC, "createdAt"); // createdAt or created_at based on use in this findAll Query is ENtity JPA query or Native Query
        Short statusCode = (status != null && !status.trim().isEmpty()) ? StatusEnum.from(status).getCode() : null;
        return repository.findAll[EntityName](search, statusCode, SecurityUtils.getCurrentTenantId(), pageable)
                .map(mapper::get[EntityName]ResponseFromEntity);
    }

    @Override
    @Transactional(readOnly = true)
    public [EntityName]Response get[EntityName]ByUuid(UUID uuid) {
        long tenantId = SecurityUtils.getCurrentTenantId();
        return mapper.get[EntityName]ResponseFromEntity(getEntity(uuid, tenantId));
    }

    @Override
    @Transactional
    @AuditLog(action = AuditActionEnum.UPDATE, menu = MenuEnum.[MENU_VAL])
    public void activeInactive[EntityName]Status(UUID uuid, String status) {
        [EntityName]Entity entity = getEntity(uuid, SecurityUtils.getCurrentTenantId());
        entity.setUpdatedBy(SecurityUtils.getCurrentUserId());
        entity.setUpdatedAt(LocalDateTime.now());
        entity.setStatus(StatusEnum.fromName(status).getCode());
        repository.save(entity);
        log.info("[EntityName] status updated to {}. uuid={}", status, uuid);
    }

    @Override
    @Transactional
    @AuditLog(action = AuditActionEnum.DELETE, menu = MenuEnum.[MENU_VAL])
    public void deleteBulk[EntityName]sStatus(List<UUID> uuids) {
        if (!CollectionUtils.isEmpty(uuids)) {
            int rows = repository.deleteBulk[EntityName](uuids, SecurityUtils.getCurrentTenantId(), SecurityUtils.getCurrentUserId());
            log.info("[EntityName]s bulk delete status update: {}", rows > 0 ? "successfully" : "fail");
        }
    }

    @Override
    @AuditLog(action = AuditActionEnum.EXPORT, menu = MenuEnum.[MENU_VAL])
    public Map<String, Object> generate[EntityName]ExcelReport() {
        HashMap<String, Object> parameterMap = new HashMap<>();
        HashMap<String, Object> responseMap = new HashMap<>();
        try {
            excelExport.usingQuery(
                    [EntityName]Statics.EXCEL_COLUMN_NAME, 
                    excelQuery(),
                    responseMap, 
                    [EntityName]Statics.SHEET_NAME, 
                    parameterMap
            );
        } catch (Exception e) {
            log.error("[EntityName] excel export failed", e);
            throw new RuntimeException(e);
        }
        return parameterMap;
    }

    private String excelQuery() {
        StringBuilder query = new StringBuilder([EntityName]Statics.EXCEL_MAIN_QUERY);
        query.append(" WHERE status NOT IN(9) ");
        Long tenantId = SecurityUtils.getCurrentTenantId();
        query.append(String.format([EntityName]Statics.TENANT_FILTER, tenantId));
        return query.toString();
    }

    private [EntityName]Entity getEntity(UUID uuid, long tenantId) {
        return repository.findByUuid(uuid, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("[EntityName]"));
    }
}
```

### 2.9. Controller (`[EntityName]Controller.java`)
```java
package [package_root_path].modules.[module_name].controller;

import com.topiapi.safephv.common.constants.ApiPaths;
import com.topiapi.safephv.common.response.ApiResponse;
import com.topiapi.safephv.common.response.Meta;
import com.topiapi.safephv.common.util.CommonConstants;
import com.topiapi.safephv.common.util.CommonUtil;
import com.topiapi.safephv.common.util.ExcelGenerate;
import com.topiapi.safephv.modules.[module_name].constant.[EntityName]Constant;
import com.topiapi.safephv.modules.[module_name].request.BulkDeleteRequest;
import com.topiapi.safephv.modules.[module_name].request.[EntityName]Request;
import com.topiapi.safephv.modules.[module_name].response.[EntityName]Response;
import com.topiapi.safephv.modules.[module_name].service.[EntityName]Service;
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
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping(ApiPaths.V1 + "/[entity_name_camel]s")
@Tag(name = "[EntityName] APIs", description = "[EntityName] Management APIs.")
public class [EntityName]Controller {

    private final [EntityName]Service service;

    @PostMapping
    @Operation(summary = "Create [EntityName].")
    public ResponseEntity<ApiResponse<[EntityName]Response>> create[EntityName](
            @Valid @RequestBody [EntityName]Request request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        [EntityName]Constant.CREATED,
                        service.create[EntityName](request),
                        CommonUtil.getRequestId(httpRequest)
                ));
    }

    @PutMapping("/{[EntityCoulmnUuid]}")
    @Operation(summary = "Update [EntityName].")
    public ResponseEntity<ApiResponse<[EntityName]Response>> update[EntityName](
            @PathVariable UUID [EntityCoulmnUuid],
            @Valid @RequestBody [EntityName]Request request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.success(
                [EntityName]Constant.UPDATED,
                service.update[EntityName]([EntityCoulmnUuid], request),
                CommonUtil.getRequestId(httpRequest)
        ));
    }

    @GetMapping
    @Operation(summary = "Get All [EntityName]s.")
    public ResponseEntity<ApiResponse<List<[EntityName]Response>>> getAll[EntityName](
            @RequestParam(defaultValue = "1", value = "page") int page,
            @RequestParam(defaultValue = "10", value = "size") int size,
            @RequestParam(required = false, value = "search") String search,
            @RequestParam(required = false, value = "status") String status,
            HttpServletRequest httpRequest) {
        Page<[EntityName]Response> details = service.getAll[EntityName](page, size, search, status);
        Meta meta = CommonUtil.getMetaData(page, size, details);
        return ResponseEntity.ok(ApiResponse.success(
                [EntityName]Constant.RETRIEVED,
                details.getContent(),
                meta,
                CommonUtil.getRequestId(httpRequest)
        ));
    }

    @GetMapping("/{[EntityCoulmnUuid]}")
    @Operation(summary = "Get [EntityName] by UUID.")
    public ResponseEntity<ApiResponse<[EntityName]Response>> get[EntityName]ByUuid(
            @PathVariable UUID [EntityCoulmnUuid],
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.success(
                [EntityName]Constant.RETRIEVED,
                service.get[EntityName]ByUuid([EntityCoulmnUuid]),
                CommonUtil.getRequestId(httpRequest)
        ));
    }

    @PatchMapping("/status/{[EntityCoulmnUuid]}")
    @Operation(summary = "Active or inactive [EntityName] status.")
    public ResponseEntity<ApiResponse<Void>> activeInactive[EntityName]Status(
            @PathVariable UUID [EntityCoulmnUuid],
            @RequestParam String status,
            HttpServletRequest httpRequest) {
        service.activeInactive[EntityName]Status([EntityCoulmnUuid], status);
        return ResponseEntity.ok(ApiResponse.success(
                [EntityName]Constant.STATUS_UPDATED,
                CommonUtil.getRequestId(httpRequest)
        ));
    }

    @DeleteMapping
    @Operation(summary = "Single or bulk Delete [EntityName]s.")
    public ResponseEntity<ApiResponse<Void>> deleteBulk[EntityName]sStatus(
            @Valid @RequestBody BulkDeleteRequest bulkDeleteRequest,
            HttpServletRequest httpRequest) {
        service.deleteBulk[EntityName]sStatus(bulkDeleteRequest.getUuids());
        return ResponseEntity.ok(ApiResponse.success(
                [EntityName]Constant.DELETED_ALL,
                CommonUtil.getRequestId(httpRequest)
        ));
    }

    @PostMapping("/excel-export")
    @Operation(summary = "Export [EntityName]s to Excel.")
    public void generate[EntityName]ExcelReport(HttpServletResponse httpServletResponse) {
        Map<String, Object> excelDataMap = service.generate[EntityName]ExcelReport();
        ExcelGenerate.generateExcel(excelDataMap, httpServletResponse, CommonConstants.EXCEl_DATA,
                "[EntityName]");
    }
}
```

---

## 3. Essential Common Utilities Guidelines

Always utilize existing common utility and service classes:

1. **`CommonUtility`**:
   - Use `CommonUtility.validateNullEmptyTrim(str)` in Mappers and Entities instead of manual ternary string trimming (`str != null ? str.trim() : null`).
   - Use `CommonUtility.validateNullAndEmpty(obj)` for validating non-null and non-blank object values.
   - Use `CommonUtility.extractBooleanNf(input)` for handling Null-Flavour boolean conversions.
   - Use `CommonUtility.getStatusCode(status)` for converting status strings to status codes.
2. **`CommonUtil`**:
   - Use `CommonUtil.getPageable(page, size, sortDirection, field)` for building Spring Data `Pageable`.
   - Use `CommonUtil.getMetaData(page)` for building pagination response metadata.
   - Use `CommonUtil.getRequestId(httpRequest)` for logging/response correlation request IDs.
3. **`CaseCommonService`**:
   - Use for looking up master entity entities by UUID and resolving internal database IDs.

