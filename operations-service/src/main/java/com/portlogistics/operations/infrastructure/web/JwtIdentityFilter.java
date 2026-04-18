package com.portlogistics.operations.infrastructure.web;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.crypto.SecretKey;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Collections;
import java.util.Enumeration;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Component
public class JwtIdentityFilter extends OncePerRequestFilter {

    private static final String BEARER = "Bearer ";
    private static final List<String> SKIP_PATHS = List.of(
            "/actuator",
            "/v3/api-docs",
            "/swagger-ui",
            "/error"
    );

    private final SecretKey key;

    public JwtIdentityFilter(
            @Value("${app.jwt.secret:port-logistics-jwt-secret-change-in-production-min-256-bits}") String secret
    ) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return SKIP_PATHS.stream().anyMatch(path::startsWith);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String auth = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (auth == null || !auth.startsWith(BEARER)) {
            writeUnauthorized(request, response, "unauthorized", "Missing or invalid Authorization header");
            return;
        }

        try {
            String token = auth.substring(BEARER.length()).trim();
            Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            String username = claims.getSubject();
            String role = claims.get("role", String.class);
            String normalizedRole = role != null ? role.trim().toUpperCase() : "";
            Long clientId = claims.get("clientId", Long.class);

            if ("CLIENT".equals(normalizedRole) && clientId == null) {
                writeForbidden(request, response, "forbidden", "Client account is not linked to a client profile");
                return;
            }

            HttpServletRequest wrapped = new IdentityHeadersRequestWrapper(
                    request,
                    username != null ? username : "",
                    normalizedRole,
                    clientId
            );
            filterChain.doFilter(wrapped, response);
        } catch (Exception ex) {
            writeUnauthorized(request, response, "unauthorized", "Invalid token");
        }
    }

    private void writeUnauthorized(HttpServletRequest request, HttpServletResponse response, String code, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        String requestId = request.getHeader("X-Request-Id");
        if (requestId != null && !requestId.isBlank()) {
            response.setHeader("X-Request-Id", requestId);
        }
        response.getWriter().write(errorBody(code, message, request.getRequestURI(), requestId));
    }

    private void writeForbidden(HttpServletRequest request, HttpServletResponse response, String code, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        String requestId = request.getHeader("X-Request-Id");
        if (requestId != null && !requestId.isBlank()) {
            response.setHeader("X-Request-Id", requestId);
        }
        response.getWriter().write(errorBody(code, message, request.getRequestURI(), requestId));
    }

    private static String errorBody(String code, String message, String path, String requestId) {
        String safeCode = escapeJson(code == null ? "error" : code);
        String safeMessage = escapeJson(message == null ? "Unexpected error" : message);
        String safePath = escapeJson(path == null ? "" : path);
        String timestamp = escapeJson(Instant.now().toString());
        String safeRequestId = escapeJson(requestId == null ? "" : requestId);
        return "{\"code\":\"" + safeCode + "\",\"message\":\"" + safeMessage + "\",\"timestamp\":\""
                + timestamp + "\",\"path\":\"" + safePath + "\",\"requestId\":\"" + safeRequestId
                + "\",\"error\":\"" + safeMessage + "\"}";
    }

    private static String escapeJson(String value) {
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private static class IdentityHeadersRequestWrapper extends HttpServletRequestWrapper {
        private final String username;
        private final String role;
        private final Long clientId;

        IdentityHeadersRequestWrapper(HttpServletRequest request, String username, String role, Long clientId) {
            super(request);
            this.username = username;
            this.role = role;
            this.clientId = clientId;
        }

        @Override
        public String getHeader(String name) {
            if ("X-Auth-Username".equalsIgnoreCase(name)) {
                return username;
            }
            if ("X-User-Role".equalsIgnoreCase(name)) {
                return role;
            }
            if ("X-Client-Id".equalsIgnoreCase(name)) {
                return clientId != null ? String.valueOf(clientId) : null;
            }
            return super.getHeader(name);
        }

        @Override
        public Enumeration<String> getHeaders(String name) {
            String value = getHeader(name);
            if (value == null) {
                return Collections.emptyEnumeration();
            }
            return Collections.enumeration(List.of(value));
        }

        @Override
        public Enumeration<String> getHeaderNames() {
            Set<String> names = new LinkedHashSet<>(Collections.list(super.getHeaderNames()));
            names.add("X-Auth-Username");
            names.add("X-User-Role");
            names.add("X-Client-Id");
            return Collections.enumeration(names);
        }
    }
}
