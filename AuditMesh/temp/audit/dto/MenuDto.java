package com.topiapi.safephv.common.audit.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class MenuDto {
    private int id;
    private String code;
    private String name;
}
