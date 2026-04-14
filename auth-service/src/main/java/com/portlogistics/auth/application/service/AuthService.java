package com.portlogistics.auth.application.service;

import com.portlogistics.auth.application.dto.CreateUserRequest;
import com.portlogistics.auth.application.dto.LoginRequest;
import com.portlogistics.auth.application.dto.UpdateUserRequest;
import com.portlogistics.auth.application.dto.LoginResponse;
import com.portlogistics.auth.application.dto.RegisterRequest;
import com.portlogistics.auth.application.dto.RoleChangeAuditItemDto;
import com.portlogistics.auth.application.dto.UserListItemDto;
import com.portlogistics.auth.application.dto.PagedResultDto;
import com.portlogistics.auth.config.JwtUtil;
import com.portlogistics.auth.infrastructure.persistence.UserEntity;
import com.portlogistics.auth.infrastructure.persistence.RoleChangeAuditEntity;
import com.portlogistics.auth.infrastructure.persistence.RoleChangeAuditRepository;
import com.portlogistics.auth.infrastructure.persistence.UserRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final RoleChangeAuditRepository roleChangeAuditRepository;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil, RoleChangeAuditRepository roleChangeAuditRepository) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.roleChangeAuditRepository = roleChangeAuditRepository;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        UserEntity user = userRepository.findByUsername(request.getUsername().trim())
                .orElseThrow(() -> new BadCredentialsException("Invalid username or password"));
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid username or password");
        }
        if (!user.isApproved()) {
            throw new BadCredentialsException("Account pending approval");
        }
        if ("CLIENT".equalsIgnoreCase(user.getRole()) && user.getOperationsClientId() == null) {
            throw new BadCredentialsException("Client account not linked to a company");
        }
        String token = jwtUtil.generateToken(user.getUsername(), user.getRole(), user.getOperationsClientId());
        LoginResponse response = new LoginResponse();
        response.setToken(token);
        response.setUsername(user.getUsername());
        response.setRole(user.getRole());
        response.setOperationsClientId(user.getOperationsClientId());
        return response;
    }

    @Transactional
    public LoginResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername().trim())) {
            throw new IllegalArgumentException("Username already exists");
        }
        UserEntity user = new UserEntity();
        user.setUsername(request.getUsername().trim());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        String role = request.getRole() != null ? request.getRole().trim().toUpperCase() : "AGENT";
        if (!"AGENT".equals(role) && !"CLIENT".equals(role)) {
            role = "AGENT"; // only AGENT and CLIENT can self-register; ADMIN is created manually
        }
        user.setRole(role);
        user.setApproved(false); // must be approved by admin before login
        user = userRepository.save(user);
        LoginResponse response = new LoginResponse();
        response.setUsername(user.getUsername());
        response.setRole(user.getRole());
        response.setOperationsClientId(user.getOperationsClientId());
        response.setPendingApproval(true);
        // no token: user cannot use the app until admin approves
        return response;
    }

    @Transactional(readOnly = true)
    public List<UserListItemDto> listUsers() {
        return userRepository.findAll().stream()
                .sorted((a, b) -> a.getUsername().compareToIgnoreCase(b.getUsername()))
                .map(this::toListItem)
                .toList();
    }

    @Transactional
    public UserListItemDto createUser(CreateUserRequest request) {
        if (userRepository.existsByUsername(request.getUsername().trim())) {
            throw new IllegalArgumentException("Username already exists");
        }
        String role = request.getRole() != null ? request.getRole().trim().toUpperCase() : "AGENT";
        if (!"ADMIN".equals(role) && !"AGENT".equals(role) && !"CLIENT".equals(role)) {
            role = "AGENT";
        }
        UserEntity user = new UserEntity();
        user.setUsername(request.getUsername().trim());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(role);
        user.setOperationsClientId("CLIENT".equals(role) ? request.getOperationsClientId() : null);
        user.setApproved(true); // admin-created users are pre-approved
        user = userRepository.save(user);
        return toListItem(user);
    }

    @Transactional
    public UserListItemDto approveUser(Long id) {
        UserEntity user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.setApproved(true);
        user = userRepository.save(user);
        return toListItem(user);
    }

    @Transactional
    public UserListItemDto updateUser(Long id, UpdateUserRequest request, String changedBy) {
        UserEntity user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        String previousRole = user.getRole();
        String role = request.getRole() != null ? request.getRole().trim().toUpperCase() : user.getRole();
        if (!"ADMIN".equals(role) && !"AGENT".equals(role) && !"CLIENT".equals(role)) {
            role = user.getRole();
        }
        user.setRole(role);
        user.setOperationsClientId("CLIENT".equals(role) ? request.getOperationsClientId() : null);
        if (request.getNewPassword() != null && !request.getNewPassword().isBlank()) {
            if (request.getNewPassword().length() < 4) {
                throw new IllegalArgumentException("Password must be at least 4 characters");
            }
            user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        }
        user = userRepository.save(user);
        if (previousRole != null && !previousRole.equalsIgnoreCase(user.getRole())) {
            RoleChangeAuditEntity audit = new RoleChangeAuditEntity();
            audit.setTargetUserId(user.getId());
            audit.setTargetUsername(user.getUsername());
            audit.setFromRole(previousRole);
            audit.setToRole(user.getRole());
            audit.setChangedBy(changedBy != null && !changedBy.isBlank() ? changedBy : "admin");
            roleChangeAuditRepository.save(audit);
        }
        return toListItem(user);
    }

    @Transactional(readOnly = true)
    public PagedResultDto<RoleChangeAuditItemDto> listRoleChangeAudit(String query, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.max(1, Math.min(size, 100));
        var p = roleChangeAuditRepository.search(query, PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "changedAt")));
        PagedResultDto<RoleChangeAuditItemDto> result = new PagedResultDto<>();
        result.setPage(p.getNumber());
        result.setSize(p.getSize());
        result.setTotalElements(p.getTotalElements());
        result.setTotalPages(p.getTotalPages());
        result.setContent(p.getContent().stream().map(a -> {
            RoleChangeAuditItemDto dto = new RoleChangeAuditItemDto();
            dto.setId(a.getId());
            dto.setTargetUserId(a.getTargetUserId());
            dto.setTargetUsername(a.getTargetUsername());
            dto.setFromRole(a.getFromRole());
            dto.setToRole(a.getToRole());
            dto.setChangedBy(a.getChangedBy());
            dto.setChangedAt(a.getChangedAt());
            return dto;
        }).toList());
        return result;
    }

    @Transactional(readOnly = true)
    public PagedResultDto<UserListItemDto> listClientMappingIssues(String query, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.max(1, Math.min(size, 100));
        var p = userRepository.findClientMappingIssues(query, PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.ASC, "username")));
        PagedResultDto<UserListItemDto> result = new PagedResultDto<>();
        result.setPage(p.getNumber());
        result.setSize(p.getSize());
        result.setTotalElements(p.getTotalElements());
        result.setTotalPages(p.getTotalPages());
        result.setContent(p.getContent().stream().map(this::toListItem).toList());
        return result;
    }

    @Transactional
    public void deleteUser(Long id, String currentUsername) {
        UserEntity user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (currentUsername != null && currentUsername.equalsIgnoreCase(user.getUsername())) {
            throw new IllegalArgumentException("Cannot delete your own account");
        }
        userRepository.delete(user);
    }

    private UserListItemDto toListItem(UserEntity u) {
        UserListItemDto dto = new UserListItemDto();
        dto.setId(u.getId());
        dto.setUsername(u.getUsername());
        dto.setRole(u.getRole());
        dto.setApproved(u.isApproved());
        dto.setOperationsClientId(u.getOperationsClientId());
        return dto;
    }
}
