package com.portlogistics.auth.application.dto;

public class LoginResponse {

    private String token;
    private String username;
    private String role;
    private boolean pendingApproval;
    private Long operationsClientId;

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public boolean isPendingApproval() { return pendingApproval; }
    public void setPendingApproval(boolean pendingApproval) { this.pendingApproval = pendingApproval; }
    public Long getOperationsClientId() { return operationsClientId; }
    public void setOperationsClientId(Long operationsClientId) { this.operationsClientId = operationsClientId; }
}
