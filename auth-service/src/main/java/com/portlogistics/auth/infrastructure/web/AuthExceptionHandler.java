package com.portlogistics.auth.infrastructure.web;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class AuthExceptionHandler {

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<Map<String, Object>> handleBadCredentials(BadCredentialsException e, HttpServletRequest request) {
        String message = e.getMessage() != null ? e.getMessage() : "Invalid username or password";
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(errorBody("unauthorized", message, request));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalArgument(IllegalArgumentException e, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(errorBody("bad_request", e.getMessage(), request));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleAny(Exception e, HttpServletRequest request) {
        String message = e.getMessage() != null ? e.getMessage() : "Unexpected error";
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(errorBody("internal_error", message, request));
    }

    private static Map<String, Object> errorBody(String code, String message, HttpServletRequest request) {
        String safeMessage = (message == null || message.isBlank()) ? "Unexpected error" : message;
        String requestId = request != null ? request.getHeader("X-Request-Id") : null;
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("code", code);
        body.put("message", safeMessage);
        body.put("timestamp", Instant.now().toString());
        body.put("path", request != null ? request.getRequestURI() : "");
        body.put("requestId", requestId != null ? requestId : "");
        // Backward compatibility for existing UI clients.
        body.put("error", safeMessage);
        return body;
    }
}
