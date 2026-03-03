package com.portlogistics.operations.domain;

/**
 * Lifecycle state of a physical movement.
 * Flow: PLANNED → IN_PROGRESS → COMPLETED | FAILED, or → CANCELLED
 */
public enum MovementStatus {
    PLANNED,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED,
    FAILED
}
