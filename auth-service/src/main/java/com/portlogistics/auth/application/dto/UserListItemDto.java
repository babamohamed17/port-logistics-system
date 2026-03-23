package com.portlogistics.auth.application.dto;

public class UserListItemDto {

    private Long id;
    private String username;
    private String role;
    private boolean approved;
    private Long operationsClientId;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public boolean isApproved() { return approved; }
    public void setApproved(boolean approved) { this.approved = approved; }
    public Long getOperationsClientId() { return operationsClientId; }
    public void setOperationsClientId(Long operationsClientId) { this.operationsClientId = operationsClientId; }
}
