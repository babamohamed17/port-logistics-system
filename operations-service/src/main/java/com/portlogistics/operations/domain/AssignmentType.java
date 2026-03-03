package com.portlogistics.operations.domain;

/**
 * Type of operational assignment (container to vessel or delivery).
 */
public enum AssignmentType {
    LOAD,      // load onto vessel
    DISCHARGE, // discharge from vessel
    DELIVERY   // gate-out by truck
}
