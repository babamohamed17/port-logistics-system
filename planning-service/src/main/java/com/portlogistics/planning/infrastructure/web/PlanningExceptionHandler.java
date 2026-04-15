package com.portlogistics.planning.infrastructure.web;

import com.portlogistics.planning.domain.PlanningException;
import com.portlogistics.planning.domain.PlanningAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class PlanningExceptionHandler {

    @ExceptionHandler(PlanningException.class)
    public ResponseEntity<Map<String, String>> handlePlanningException(PlanningException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(Map.of("error", "planning_error", "message", ex.getMessage()));
    }

    @ExceptionHandler(PlanningAccessException.class)
    public ResponseEntity<Map<String, String>> handleAccessException(PlanningAccessException ex) {
        return ResponseEntity
                .status(HttpStatus.FORBIDDEN)
                .body(Map.of("error", "planning_access_denied", "message", ex.getMessage()));
    }
}
