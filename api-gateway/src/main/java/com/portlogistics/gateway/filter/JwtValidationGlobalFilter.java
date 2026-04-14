package com.portlogistics.gateway.filter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.List;

@Component
public class JwtValidationGlobalFilter implements GlobalFilter, Ordered {

    private static final String BEARER = "Bearer ";
    private static final List<String> CLIENT_ALLOWED_GET_PATHS = List.of(
            "/api/operations/yard-slots",
            "/api/operations/containers/search",
            "/api/operations/movements",
            "/api/operations/client/alerts",
            "/api/operations/client/requests",
            "/api/operations/notifications",
            "/api/analytics/kpis/yard-occupancy",
            "/api/analytics/kpis/containers-inside",
            "/api/analytics/kpis/average-dwell-time",
            "/api/analytics/dashboard"
    );
    private static final List<String> SKIP_PATHS = List.of(
            "/api/auth/login",
            "/api/auth/register",
            "/api/eta/health",
            "/actuator",
            "/v3/api-docs",
            "/swagger-ui"
    );

    private final SecretKey key;

    public JwtValidationGlobalFilter(@Value("${app.jwt.secret:port-logistics-jwt-secret-change-in-production-min-256-bits}") String secret) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getPath().value();
        if (SKIP_PATHS.stream().anyMatch(path::startsWith)) {
            return chain.filter(exchange);
        }
        if (!path.startsWith("/api/")) {
            return chain.filter(exchange);
        }
        if (path.contains("/swagger-ui") || path.contains("/v3/api-docs")) {
            return chain.filter(exchange);
        }
        String auth = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (auth == null || !auth.startsWith(BEARER)) {
            return respondUnauthorized(exchange, "Missing or invalid Authorization header");
        }
        String token = auth.substring(BEARER.length()).trim();
        try {
            Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            String username = claims.getSubject();
            String role = claims.get("role", String.class);
            String normalizedRole = role != null ? role.trim().toUpperCase() : null;
            Long clientId = claims.get("clientId", Long.class);
            if (normalizedRole != null && "CLIENT".equals(normalizedRole)) {
                if (clientId == null) {
                    return respondForbidden(exchange, "Client account is not linked to a client profile");
                }
                HttpMethod method = exchange.getRequest().getMethod();
                boolean isClientRequestCreate = HttpMethod.POST.equals(method) && path.startsWith("/api/operations/client/requests");
                boolean isClientRequestCancel = HttpMethod.DELETE.equals(method) && path.startsWith("/api/operations/client/requests/");
                boolean isClientNotificationRead = HttpMethod.PATCH.equals(method) && (path.startsWith("/api/operations/notifications/") || path.equals("/api/operations/notifications/read-all"));
                if (method != null && method != HttpMethod.GET && method != HttpMethod.HEAD && method != HttpMethod.OPTIONS && !isClientRequestCreate && !isClientRequestCancel && !isClientNotificationRead) {
                    return respondForbidden(exchange, "Client role cannot perform this operation");
                }
                boolean allowedPath = CLIENT_ALLOWED_GET_PATHS.stream().anyMatch(path::startsWith);
                if (!allowedPath) {
                    return respondForbidden(exchange, "Client role cannot access this resource");
                }
            }
            ServerHttpRequest mutatedRequest = exchange.getRequest().mutate()
                    .header("X-Auth-Username", username != null ? username : "")
                    .header("X-User-Role", normalizedRole != null ? normalizedRole : "")
                    .headers(h -> {
                        h.remove("X-Client-Id");
                        if (clientId != null) {
                            h.add("X-Client-Id", String.valueOf(clientId));
                        }
                    })
                    .build();
            return chain.filter(exchange.mutate().request(mutatedRequest).build());
        } catch (Exception e) {
            return respondUnauthorized(exchange, "Invalid token");
        }
    }

    private Mono<Void> respondForbidden(ServerWebExchange exchange, String message) {
        exchange.getResponse().setStatusCode(HttpStatus.FORBIDDEN);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        byte[] body = ("{\"error\":\"" + message.replace("\"", "\\\"") + "\"}").getBytes(StandardCharsets.UTF_8);
        DataBuffer buffer = exchange.getResponse().bufferFactory().wrap(body);
        return exchange.getResponse().writeWith(Mono.just(buffer));
    }

    @Override
    public int getOrder() {
        return -100;
    }

    private Mono<Void> respondUnauthorized(ServerWebExchange exchange, String message) {
        exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        byte[] body = ("{\"error\":\"" + message.replace("\"", "\\\"") + "\"}").getBytes(StandardCharsets.UTF_8);
        DataBuffer buffer = exchange.getResponse().bufferFactory().wrap(body);
        return exchange.getResponse().writeWith(Mono.just(buffer));
    }
}
