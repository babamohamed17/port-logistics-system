package com.portlogistics.analytics.application.service;

import com.portlogistics.analytics.application.dto.*;
import com.portlogistics.analytics.infrastructure.persistence.KpiRepository;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;

import java.util.Collections;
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

    public ContainersInsideKpi getContainersInside(Long clientScopeId) {
        return clientScopeId != null
                ? kpiRepository.findContainersInsideByClient(clientScopeId)
                : kpiRepository.findContainersInside();
    }

    public List<DailyThroughputKpi> getDailyThroughput(Integer lastDays, Long clientScopeId) {
        int days = lastDays != null && lastDays > 0 ? lastDays : DEFAULT_DAILY_THROUGHPUT_DAYS;
        return clientScopeId != null
                ? kpiRepository.findDailyThroughputByClient(clientScopeId, days)
                : kpiRepository.findDailyThroughput(days);
    }

    public YardOccupancyKpi getYardOccupancy(Long clientScopeId) {
        return clientScopeId != null
                ? kpiRepository.findYardOccupancyByClient(clientScopeId)
                : kpiRepository.findYardOccupancy();
    }

    public List<VesselLoadFactorKpi> getVesselLoadFactor(Long clientScopeId) {
        return clientScopeId != null
                ? kpiRepository.findVesselLoadFactorByClient(clientScopeId)
                : kpiRepository.findVesselLoadFactor();
    }

    public AverageDwellTimeKpi getAverageDwellTime(Long clientScopeId) {
        return clientScopeId != null
                ? kpiRepository.findAverageDwellTimeByClient(clientScopeId)
                : kpiRepository.findAverageDwellTime();
    }

    public DashboardKpis getDashboard(Integer dailyThroughputDays, Long clientScopeId) {
        int days = dailyThroughputDays != null && dailyThroughputDays > 0 ? dailyThroughputDays : DEFAULT_DAILY_THROUGHPUT_DAYS;
        try {
            return new DashboardKpis(
                getContainersInside(clientScopeId),
                getYardOccupancy(clientScopeId),
                getAverageDwellTime(clientScopeId),
                getDailyThroughput(days, clientScopeId),
                getVesselLoadFactor(clientScopeId)
            );
        } catch (DataAccessException e) {
            // DB empty, schema not ready, or SQL error: return zeros so dashboard still loads
            return new DashboardKpis(
                new ContainersInsideKpi(0L, 0L),
                new YardOccupancyKpi(0L, 0L, 0.0),
                new AverageDwellTimeKpi(0.0, 0L),
                Collections.emptyList(),
                Collections.emptyList()
            );
        }
    }
}
