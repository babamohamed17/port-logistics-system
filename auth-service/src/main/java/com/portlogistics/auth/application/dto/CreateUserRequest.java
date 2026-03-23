package com.portlogistics.auth.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CreateUserRequest {

    @NotBlank
    @Size(min = 2, max = 64)
    private String username;

    @NotBlank
    @Size(min = 4)
    private String password;

    @NotBlank
    @Size(max = 32)
    private String role = "AGENT";

    /** Optional link to operations client id (required for CLIENT data scoping). */
    private Long operationsClientId;

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public Long getOperationsClientId() { return operationsClientId; }
    public void setOperationsClientId(Long operationsClientId) { this.operationsClientId = operationsClientId; }
}
