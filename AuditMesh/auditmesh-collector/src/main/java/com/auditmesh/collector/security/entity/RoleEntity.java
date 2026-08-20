package com.auditmesh.collector.security.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * AuditMesh v2 — RBAC Role entity backed by sys_role table.
 */
@Entity
@Table(name = "sys_role")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoleEntity {

    @Id
    @Column(name = "role_id")
    private Integer roleId;

    @Column(name = "role_name", nullable = false, unique = true, length = 50)
    private String roleName;

    @Column(name = "description", length = 200)
    private String description;
}
