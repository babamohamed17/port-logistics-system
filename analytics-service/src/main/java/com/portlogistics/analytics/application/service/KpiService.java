package com.portlogistics.analytics.application.service;

import com.portlogistics.analytics.application.dto.*;
import com.portlogistics.analytics.infrastructure.persistence.KpiRepository;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Read-only service for dashboard KPIs. Delegates to aggregated SQL in KpiRepository.
 */
@Service
public class KpiService {

    private static final int DEFAULT_DAILY_THROUGHPUT_DAYS = 30;

    private final KpiRepository kpiRepository;

    public KpiService(KpiRepository kpiRepository) {
        this.kpiRepository = kpiRepository;
    }

    public ContainersInsideKpi getContainersInside() {
        return kpiRepository.findContainersInside();
    }

    public List<DailyThroughputKpi> getDailyThroughput(Integer lastDays) {
        int days = lastDays != null && lastDays > 0 ? lastDays : DEFAULT_DAILY_THROUGHPUT_DAYS;
        return kpiRepository.findDailyThroughput(days);
    }

    public YardOccupancyKpi getYardOccupancy() {
        return kpiRepository.findYardOccupancy();
    }

    public List<VesselLoadFactorKpi> getVesselLoadFactor() {
        return kpiRepository.findVesselLoadFactor();
    }

    public AverageDwellTimeKpi getAverageDwellTime() {
        return kpiRepository.findAverageDwellTime();
    }

    public DashboardKpis getDashboard(Integer dailyThroughputDays) {
        return new DashboardKpis(
            kpiRepository.findContainersInside(),
            kpiRepository.findYardOccupancy(),
            kpiRepository.findAverageDwellTime(),
            kpiRepository.findDailyThroughput(dailyThroughputDays != null && dailyThroughputDays > 0 ? dailyThroughputDays : DEFAULT_DAILY_THROUGHPUT_DAYS),
            kpiRepository.findVesselLoadFactor()
        );
    }
}
