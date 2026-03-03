package com.portlogistics.operations.domain;

/**
 * Lifecycle state of a vessel call at the terminal.
 * Flow: EXPECTED → ARRIVED → BERTHED → OPERATIONS_IN_PROGRESS → OPERATIONS_COMPLETED → DEPARTED
 */
public enum VesselStatus {
    EXPECTED,
    ARRIVED,
    BERTHED,
    OPERATIONS_IN_PROGRESS,
    OPERATIONS_COMPLETED,
    DEPARTED
}
