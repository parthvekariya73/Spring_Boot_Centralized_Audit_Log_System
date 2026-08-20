package com.auditmesh.collector.security.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TokenResponse {

    private String  accessToken;
    private String  refreshToken;
    private String  tokenType;
    private long    expiresIn;    // seconds until access token expires
    private String  username;
    private String  role;
    private Long    userId;
}
