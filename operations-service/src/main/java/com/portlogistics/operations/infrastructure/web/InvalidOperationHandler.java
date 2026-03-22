package com.portlogistics.operations.infrastructure.web;

import com.portlogistics.operations.domain.InvalidOperationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

/**
 * Maps domain InvalidOperationException to 409 Conflict.
 * All other exceptions return 500 with message so the UI can show the real error.
 */
@RestControllerAdvice
public class InvalidOperationHandler {

    private static final Logger log = LoggerFactory.getLogger(InvalidOperationHandler.class);

    @ExceptionHandler(InvalidOperationException.class)
    public ResponseEntity<Map<String, String>> handleInvalidOperation(InvalidOperationException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(Map.of("error", "invalid_operation", "message", ex.getMessage() != null ? ex.getMessage() : "Invalid operation"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleAny(Exception ex) {
        String message = ex.getMessage() != null && !ex.getMessage().isBlank()
                ? ex.getMessage()
                : (ex.getClass().getSimpleName() + " (no message)");
        log.error("Unhandled exception: {}", message, ex);
        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", message));
    }
}
