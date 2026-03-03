package com.portlogistics.operations.infrastructure.web;

import com.portlogistics.operations.domain.InvalidOperationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

/**
 * Maps domain InvalidOperationException to 409 Conflict (or 400 when clearly bad request).
 */
@RestControllerAdvice
public class InvalidOperationHandler {

    @ExceptionHandler(InvalidOperationException.class)
    public ResponseEntity<Map<String, String>> handleInvalidOperation(InvalidOperationException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(Map.of("error", "invalid_operation", "message", ex.getMessage()));
    }
}
