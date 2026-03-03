package com.portlogistics.planning.infrastructure.web;

import com.portlogistics.planning.domain.PlanningException;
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
}
