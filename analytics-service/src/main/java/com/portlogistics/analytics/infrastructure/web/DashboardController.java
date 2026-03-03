package com.portlogistics.analytics.infrastructure.web;

import com.portlogistics.analytics.application.dto.*;
import com.portlogistics.analytics.application.service.KpiService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Read-only dashboard API. All KPIs from aggregated SQL; no write operations.
 * Gateway strips /api/analytics so paths are relative to service root.
 */
@RestController
@RequestMapping
public class DashboardController {

    private final KpiService kpiService;

    public DashboardController(KpiService kpiService) {
        this.kpiService = kpiService;
    }

    /**
     * All KPIs in one response (dashboard payload).
     */
    @GetMapping("/dashboard")
    public ResponseEntity<DashboardKpis> getDashboard(
            @RequestParam(required = false) Integer days) {
        return ResponseEntity.ok(kpiService.getDashboard(days));
    }

    @GetMapping("/kpis/containers-inside")
    public ResponseEntity<ContainersInsideKpi> getContainersInside() {
        return ResponseEntity.ok(kpiService.getContainersInside());
    }

    @GetMapping("/kpis/daily-throughput")
    public ResponseEntity<List<DailyThroughputKpi>> getDailyThroughput(
            @RequestParam(required = false, defaultValue = "30") Integer days) {
        return ResponseEntity.ok(kpiService.getDailyThroughput(days));
    }

    @GetMapping("/kpis/yard-occupancy")
    public ResponseEntity<YardOccupancyKpi> getYardOccupancy() {
        return ResponseEntity.ok(kpiService.getYardOccupancy());
    }

    @GetMapping("/kpis/vessel-load-factor")
    public ResponseEntity<List<VesselLoadFactorKpi>> getVesselLoadFactor() {
        return ResponseEntity.ok(kpiService.getVesselLoadFactor());
    }

    @GetMapping("/kpis/average-dwell-time")
    public ResponseEntity<AverageDwellTimeKpi> getAverageDwellTime() {
        return ResponseEntity.ok(kpiService.getAverageDwellTime());
    }
}
