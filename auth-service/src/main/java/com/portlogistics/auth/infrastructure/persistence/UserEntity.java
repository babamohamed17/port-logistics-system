package com.portlogistics.auth.infrastructure.persistence;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "app_user", indexes = @Index(name = "idx_user_username", unique = true, columnList = "username"))
public class UserEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(min = 2, max = 64)
    @Column(nullable = false, unique = true, length = 64)
    private String username;

    @NotBlank
    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(length = 32)
    private String role = "AGENT";

    @Column(nullable = false, columnDefinition = "tinyint(1) default 1")
    private boolean approved = true;

    /**
     * Client linkage in operations-service (client.id).
     * Used to scope CLIENT users to their own containers/KPIs.
     */
    @Column(name = "operations_client_id")
    private Long operationsClientId;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public boolean isApproved() { return approved; }
    public void setApproved(boolean approved) { this.approved = approved; }
    public Long getOperationsClientId() { return operationsClientId; }
    public void setOperationsClientId(Long operationsClientId) { this.operationsClientId = operationsClientId; }
}
