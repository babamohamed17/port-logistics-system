package com.portlogistics.analytics.application.dto;

import java.util.List;

/**
 * Aggregated dashboard payload: all KPIs in one response.
 */
public record DashboardKpis(
    ContainersInsideKpi containersInside,
    YardOccupancyKpi yardOccupancy,
    AverageDwellTimeKpi averageDwellTime,
    List<DailyThroughputKpi> dailyThroughput,
    List<VesselLoadFactorKpi> vesselLoadFactor,
    String dataStatus,
    String dataMessage
) {}
