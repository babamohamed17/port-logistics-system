package com.portlogistics.analytics.application.dto;

import java.time.LocalDate;

/**
 * KPI: Daily throughput in TEU (gate-in and gate-out per day).
 */
public record DailyThroughputKpi(
    LocalDate date,
    long teuIn,
    long teuOut
) {}
