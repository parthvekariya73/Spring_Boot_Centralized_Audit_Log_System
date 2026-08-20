package com.auditmesh.collector.security.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class LoginRequest {

    @NotBlank(message = "Username is required.")
    @Size(max = 100)
    private String username;

    @NotBlank(message = "Password is required.")
    @Size(max = 200)
    private String password;
}
