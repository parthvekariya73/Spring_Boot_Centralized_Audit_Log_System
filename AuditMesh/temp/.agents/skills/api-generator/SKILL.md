---
name: api-generator
description: Skill to generate or update REST API endpoints following standard layered architectural patterns.
---

# Skill: API Generator (Reference)

You are a coding agent skilled at generating or updating REST APIs for Spring Boot projects. You must follow the standard corporate patterns to create robust, consistent, and error-free code.

## 1. Parameterized Placeholders
When applying this skill to a project, replace these placeholders with the project-specific values:
* `[package_root_path]`: Root package of the project (e.g., `com.company.project`).
* `[module_name]`: Sub-module name (e.g., `masters.product`, `caseInfo.general`).
* `[EntityName]`: Target model class name in PascalCase (e.g., `ProductGroup`).
* `[entity_name_camel]`: Target model property name in camelCase (e.g., `productGroup`).
* `[api_base_path]`: Base REST path prefix (e.g., `ApiPaths.V1 + "/product-groups"`).

## 2. Trigger Context
Use this skill when:
* The user requests to add a new API endpoint.
* Constructing standard CRUD controllers/services for a new database entity.
* Updating an existing API path or payload contract.

## 3. Implementation Steps

### Step 3.1: Analyze requirements
1. Identify the core resource name (`[EntityName]`).
2. Identify the endpoints needed (GET, POST, PUT, PATCH status, DELETE bulk, EXCEL).
3. Identify fields, types, and constraints (e.g. unique keys, character limits, nullable flags).

### Step 3.2: Verify directory structure
Locate or create the target package under `src/main/java/[package_root_path]/module/[module_name]/`:
* `controller/[EntityName]Controller.java`
* `request/[EntityName]Request.java`
* `request/BulkDeleteRequest.java`
* `response/[EntityName]Response.java`
* `entity/[EntityName]Entity.java`
* `mapper/[EntityName]Mapper.java`
* `projection/[EntityName]Projection.java` (if custom query projection is needed)
* `repository/[EntityName]Repository.java`
* `service/[EntityName]Service.java`
* `service/impl/[EntityName]ServiceImpl.java`
* `constant/[EntityName]Constant.java`
* `statics/[EntityName]Statics.java`

### Step 3.3: Generate request/response contracts
1. Create `request/[EntityName]Request.java` adding standard Jakarta validation annotations (`@NotBlank`, `@NotNull`, `@Pattern`, `@Size`) matching database table specifications.
2. Create `response/[EntityName]Response.java` wrapping outbound model properties with Lombok annotations (`@Data`, `@Builder`, `@NoArgsConstructor`, `@AllArgsConstructor`).

### Step 3.4: Create/Update the Mapper
Create a `@Component` class `mapper/[EntityName]Mapper.java` providing conversion methods:
* `public [EntityName]Response get[EntityName]ResponseFromEntity([EntityName]Entity entity)` (converting status and fields)

### Step 3.5: Implement Service Layer
1. Declare core CRUD methods in `service/[EntityName]Service.java` matching standard naming convention:
   * `[EntityName]Response create[EntityName]([EntityName]Request [EntityName]request);`
   * `[EntityName]Response update[EntityName](UUID [EntityCoulmnUuid]uuid, [EntityName]Request [EntityName]request);`
   * `[EntityName]Response get[EntityName]ByUuid(UUID [EntityCoulmnUuid]uuid);`
   * `void activeInactive[EntityName]Status(UUID uuid, String status);`
   * `void deleteBulk[EntityName]sStatus(List<UUID> [EntityCoulmnUuid]uuids);`
   * `Page<[EntityName]Response> getAll[EntityName](int page, int size, String search, String status);`
   * `Map<String, Object> generate[EntityName]ExcelReport();`
2. Implement class `service/impl/[EntityName]ServiceImpl.java`. Mark with `@Service`, `@RequiredArgsConstructor`, `@Slf4j`, and `@Transactional(readOnly = true)`.
3. Add modifying operations with `@Transactional` and audit logs:
   ```java
   @Transactional
   @AuditLog(action = AuditActionEnum.CREATE, menu = MenuEnum.[MENU_VAL])
   public [EntityName]Response create[EntityName]([EntityName]Request request) { ... }
   ```
4. Query databases through repositories. For pagination, page index starts at 1, resolve via:
   `Pageable pageable = CommonUtil.getPageable(page, size, Sort.Direction.DESC, "createdAt");`
5. Wrap pagination pages returning:
   `return new CacheablePage<>(repository.findAll[EntityName](...).map(mapper::get[EntityName]ResponseFromEntity));`

### Step 3.6: Create REST Controller
1. Create `controller/[EntityName]Controller.java` extending versioned path mappings.
2. Use exact naming conventions:
   * `@PostMapping` -> `create[EntityName](...)`
   * `@PutMapping("/{[EntityCoulmnUuid]uuid}")` -> `update[EntityName](...)`
   * `@GetMapping("/{EntityCoulmnUuid}")` -> `get[EntityName]ByUuid(...)`
   * `@GetMapping` -> `getAll[EntityName](...)` (resolving pagination metadata using `Meta meta = CommonUtil.getMetaData(page, size, pageDetails);`)
   * `@PatchMapping("/status/{EntityCoulmnUuid}")` -> `activeInactive[EntityName]Status(...)` (returns success message and requestId, but no body data)
   * `@DeleteMapping` -> `deleteBulk[EntityName]sStatus(@RequestBody BulkDeleteRequest bulkDeleteRequest, ...)` (bulk deletion instead of single soft delete)
   * `@PostMapping("/excel-export")` -> `generate[EntityName]ExcelReport(HttpServletResponse httpServletResponse)` calling service, generating via:
     `ExcelGenerate.generateExcel(excelDataMap, httpServletResponse, CommonConstants.EXCEl_DATA, CommonConstants.[ENTITY_CONSTANT]);`

## 4. Coding Standards Checklist
1. **Bulk Delete**: Always design `@DeleteMapping` without path parameters, accepting a `@RequestBody BulkDeleteRequest` enclosing lists of UUIDs. Single delete APIs are excluded.
2. **Repository Naming**: Parameters in `@Query` bindings must match variable names exactly (e.g. `@Param("productGroupName") String productGroupName`).
3. **Tenant Context**: All methods check tenant-scoping isolation through `SecurityUtils.getCurrentTenantId()`.
4. **Status Column**: Active state maps to `1`, inactive to `0`, and soft-deleted records to `9`. Exclude `status NOT IN (9)` in retrievals.

## Most important Rules taht you should follow :-
1. do not create different dtos for create and update time 
2. any variable name with proper and perfect 
3. **Date/Time Response Formatting Rule**: In Response DTOs, all date/time fields (`LocalDateTime`, `initialReceiptDate`, `createdAt`, `updatedAt`, etc.) must be defined as `String`. In Mapper implementations, convert `LocalDateTime` values to ISO UTC string at response time using `CommonUtil.formatUtc(date)` (e.g., `.initialReceiptDate(CommonUtil.formatUtc(projection.getInitialReceiptDate()))`).