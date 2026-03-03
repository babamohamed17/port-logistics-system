package com.portlogistics.analytics.application.dto;

/**
 * KPI: Containers currently inside the terminal (status != GATED_OUT).
 */
public record ContainersInsideKpi(
    long count,
    long teu
) {}
