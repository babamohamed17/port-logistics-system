package com.portlogistics.auth.infrastructure.web;

import com.portlogistics.auth.application.dto.CreateUserRequest;
import com.portlogistics.auth.application.dto.UpdateUserRequest;
import com.portlogistics.auth.application.dto.PagedResultDto;
import com.portlogistics.auth.application.dto.RoleChangeAuditItemDto;
import com.portlogistics.auth.application.dto.UserListItemDto;
import com.portlogistics.auth.application.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/admin")
@Tag(name = "Admin", description = "User management (ADMIN only)")
public class AdminController {

    private final AuthService authService;

    public AdminController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/users")
    @Operation(summary = "List all users")
    public ResponseEntity<List<UserListItemDto>> listUsers() {
        return ResponseEntity.ok(authService.listUsers());
    }

    @PostMapping("/users")
    @Operation(summary = "Create user (pre-approved)")
    public ResponseEntity<UserListItemDto> createUser(@Valid @RequestBody CreateUserRequest request) {
        UserListItemDto created = authService.createUser(request);
        return ResponseEntity.status(201).body(created);
    }

    @PatchMapping("/users/{id}/approve")
    @Operation(summary = "Approve pending user")
    public ResponseEntity<UserListItemDto> approveUser(@PathVariable Long id) {
        return ResponseEntity.ok(authService.approveUser(id));
    }

    @PatchMapping("/users/{id}")
    @Operation(summary = "Update user (role, optional new password)")
    public ResponseEntity<UserListItemDto> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request,
            Authentication authentication) {
        String changedBy = authentication != null ? authentication.getName() : "admin";
        return ResponseEntity.ok(authService.updateUser(id, request, changedBy));
    }

    @GetMapping("/users/role-audit")
    @Operation(summary = "List recent role change audit")
    public ResponseEntity<PagedResultDto<RoleChangeAuditItemDto>> listRoleAudit(
            @RequestParam(value = "q", required = false) String query,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(authService.listRoleChangeAudit(query, page, size));
    }

    @GetMapping("/users/mapping-issues")
    @Operation(summary = "List client-user mapping issues")
    public ResponseEntity<PagedResultDto<UserListItemDto>> listClientMappingIssues(
            @RequestParam(value = "q", required = false) String query,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(authService.listClientMappingIssues(query, page, size));
    }

    @DeleteMapping("/users/{id}")
    @Operation(summary = "Delete user")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id, Authentication authentication) {
        String currentUsername = authentication != null ? authentication.getName() : null;
        authService.deleteUser(id, currentUsername);
        return ResponseEntity.noContent().build();
    }
}
