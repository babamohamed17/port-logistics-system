package com.portlogistics.operations.domain;

/**
 * Lifecycle state of a container at the terminal.
 * Flow: RECEIVED → IN_YARD ⇄ ASSIGNED → LOADED | DISCHARGED → … → GATED_OUT
 */
public enum ContainerStatus {
    RECEIVED,
    IN_YARD,
    ASSIGNED,
    LOADED,
    DISCHARGED,
    GATED_OUT
}
