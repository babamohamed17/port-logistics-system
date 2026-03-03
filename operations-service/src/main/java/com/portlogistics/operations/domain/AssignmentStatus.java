package com.portlogistics.operations.domain;

/**
 * Lifecycle state of an assignment.
 * Flow: PENDING → CONFIRMED → IN_PROGRESS → COMPLETED, or any → CANCELLED
 */
public enum AssignmentStatus {
    PENDING,
    CONFIRMED,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED
}
