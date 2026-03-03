package com.portlogistics.analytics.application.dto;

/**
 * KPI: Average container dwell time (received to gated_out) in hours.
 */
public record AverageDwellTimeKpi(
    double averageDwellTimeHours,
    long containersMeasured
) {}
