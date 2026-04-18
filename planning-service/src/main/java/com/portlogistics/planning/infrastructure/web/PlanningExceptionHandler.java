package com.portlogistics.planning.infrastructure.web;

import com.portlogistics.planning.domain.PlanningException;
import com.portlogistics.planning.domain.PlanningAccessException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class PlanningExceptionHandler {

    @ExceptionHandler(PlanningException.class)
    public ResponseEntity<Map<String, Object>> handlePlanningException(PlanningException ex, HttpServletRequest request) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(errorBody("planning_error", ex.getMessage(), request));
    }

    @ExceptionHandler(PlanningAccessException.class)
    public ResponseEntity<Map<String, Object>> handleAccessException(PlanningAccessException ex, HttpServletRequest request) {
        return ResponseEntity
                .status(HttpStatus.FORBIDDEN)
                .body(errorBody("planning_access_denied", ex.getMessage(), request));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleAny(Exception ex, HttpServletRequest request) {
        String message = ex.getMessage() != null ? ex.getMessage() : "Unexpected error";
        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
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
