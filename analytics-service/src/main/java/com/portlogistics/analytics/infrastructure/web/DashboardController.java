package com.portlogistics.analytics.infrastructure.web;

import com.portlogistics.analytics.application.dto.*;
import com.portlogistics.analytics.application.service.KpiService;
import com.portlogistics.analytics.domain.AnalyticsAccessException;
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
            @RequestParam(required = false) Integer days,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        requireAuthorizedRole(role);
        return ResponseEntity.ok(kpiService.getDashboard(days, resolveClientScopeId(role, clientIdHeader)));
    }

    @GetMapping("/kpis/containers-inside")
    public ResponseEntity<ContainersInsideKpi> getContainersInside(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        requireAuthorizedRole(role);
        return ResponseEntity.ok(kpiService.getContainersInside(resolveClientScopeId(role, clientIdHeader)));
    }

    @GetMapping("/kpis/daily-throughput")
    public ResponseEntity<List<DailyThroughputKpi>> getDailyThroughput(
            @RequestParam(required = false, defaultValue = "30") Integer days,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        requireAuthorizedRole(role);
        return ResponseEntity.ok(kpiService.getDailyThroughput(days, resolveClientScopeId(role, clientIdHeader)));
    }

    @GetMapping("/kpis/yard-occupancy")
    public ResponseEntity<YardOccupancyKpi> getYardOccupancy(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        requireAuthorizedRole(role);
        return ResponseEntity.ok(kpiService.getYardOccupancy(resolveClientScopeId(role, clientIdHeader)));
    }

    @GetMapping("/kpis/vessel-load-factor")
    public ResponseEntity<List<VesselLoadFactorKpi>> getVesselLoadFactor(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        requireAuthorizedRole(role);
        return ResponseEntity.ok(kpiService.getVesselLoadFactor(resolveClientScopeId(role, clientIdHeader)));
    }

    @GetMapping("/kpis/average-dwell-time")
    public ResponseEntity<AverageDwellTimeKpi> getAverageDwellTime(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        requireAuthorizedRole(role);
        return ResponseEntity.ok(kpiService.getAverageDwellTime(resolveClientScopeId(role, clientIdHeader)));
    }

    private static void requireAuthorizedRole(String role) {
        if (role == null || role.isBlank()) {
            throw new AnalyticsAccessException("Role is required");
        }
        String normalized = role.trim().toUpperCase();
        if (!"ADMIN".equals(normalized) && !"AGENT".equals(normalized) && !"CLIENT".equals(normalized)) {
            throw new AnalyticsAccessException("Access denied");
        }
    }

    private static Long resolveClientScopeId(String role, String clientIdHeader) {
        if (role == null || !"CLIENT".equalsIgnoreCase(role.trim())) {
            return null;
        }
        if (clientIdHeader == null || clientIdHeader.isBlank()) {
            throw new AnalyticsAccessException("Client scope is required for client role");
        }
        try {
            return Long.parseLong(clientIdHeader.trim());
        } catch (NumberFormatException ignored) {
            throw new AnalyticsAccessException("Invalid client scope");
        }
    }
}
