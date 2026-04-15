package com.portlogistics.analytics.infrastructure.web;

import com.portlogistics.analytics.domain.AnalyticsAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class AnalyticsExceptionHandler {

    @ExceptionHandler(AnalyticsAccessException.class)
    public ResponseEntity<Map<String, String>> handleAccess(AnalyticsAccessException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("error", "analytics_access_denied", "message", ex.getMessage()));
    }
}
