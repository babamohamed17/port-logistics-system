package com.portlogistics.operations.domain;

/**
 * Type of a single physical move (operational traceability).
 */
public enum MovementType {
    LOAD,       // container to vessel
    DISCHARGE,  // container from vessel
    RELOCATE,   // yard to yard
    GATE_IN,
    GATE_OUT
}
