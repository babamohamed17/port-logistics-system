package com.portlogistics.operations.infrastructure.web;

import com.portlogistics.operations.domain.InvalidOperationException;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Maps domain InvalidOperationException to 409 Conflict.
 * All other exceptions return 500 with message so the UI can show the real error.
 */
@RestControllerAdvice
public class InvalidOperationHandler {

    private static final Logger log = LoggerFactory.getLogger(InvalidOperationHandler.class);

    @ExceptionHandler(InvalidOperationException.class)
    public ResponseEntity<Map<String, Object>> handleInvalidOperation(InvalidOperationException ex, HttpServletRequest request) {
        String message = ex.getMessage() != null ? ex.getMessage() : "Invalid operation";
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(errorBody("invalid_operation", message, request));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleAny(Exception ex, HttpServletRequest request) {
        String message = ex.getMessage() != null && !ex.getMessage().isBlank()
                ? ex.getMessage()
                : (ex.getClass().getSimpleName() + " (no message)");
        log.error("Unhandled exception: {}", message, ex);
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
