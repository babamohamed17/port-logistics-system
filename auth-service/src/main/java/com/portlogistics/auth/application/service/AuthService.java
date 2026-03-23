package com.portlogistics.auth.application.service;

import com.portlogistics.auth.application.dto.CreateUserRequest;
import com.portlogistics.auth.application.dto.LoginRequest;
import com.portlogistics.auth.application.dto.UpdateUserRequest;
import com.portlogistics.auth.application.dto.LoginResponse;
import com.portlogistics.auth.application.dto.RegisterRequest;
import com.portlogistics.auth.application.dto.UserListItemDto;
import com.portlogistics.auth.config.JwtUtil;
import com.portlogistics.auth.infrastructure.persistence.UserEntity;
import com.portlogistics.auth.infrastructure.persistence.UserRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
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
    public UserListItemDto updateUser(Long id, UpdateUserRequest request) {
        UserEntity user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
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
        return toListItem(user);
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
