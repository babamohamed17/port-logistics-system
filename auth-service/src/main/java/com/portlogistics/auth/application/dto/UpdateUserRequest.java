package com.portlogistics.auth.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class UpdateUserRequest {

    @NotBlank
    @Size(max = 32)
    private String role = "AGENT";

    /** New password; if null or blank, password is not changed. */
    private String newPassword;

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getNewPassword() { return newPassword; }
    public void setNewPassword(String newPassword) { this.newPassword = newPassword; }
}
