package com.portlogistics.planning.domain;

/**
 * Thrown when a planning operation is invalid (e.g. over-capacity, duplicate assignment).
 */
public class PlanningException extends RuntimeException {

    public PlanningException(String message) {
        super(message);
    }

    public PlanningException(String message, Throwable cause) {
        super(message, cause);
    }
}
