package com.portlogistics.analytics.application.dto;

/**
 * KPI: Yard occupancy rate (occupied slots / total usable slots).
 */
public record YardOccupancyKpi(
    long totalSlots,
    long occupiedSlots,
    double occupancyRatePercent
) {}
