package com.portlogistics.planning.infrastructure.web;

import com.portlogistics.planning.application.dto.*;
import com.portlogistics.planning.application.service.VesselScheduleService;
import com.portlogistics.planning.domain.PlanningAccessException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Vessel scheduling and load planning API. Gateway strips /api/planning.
 */
@RestController
@RequestMapping("/vessel-schedules")
public class VesselScheduleController {

    private final VesselScheduleService vesselScheduleService;

    public VesselScheduleController(VesselScheduleService vesselScheduleService) {
        this.vesselScheduleService = vesselScheduleService;
    }

    @PostMapping
    public ResponseEntity<VesselScheduleResponse> createSchedule(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody VesselScheduleRequest request) {
        requireAgentOrAdmin(role);
        VesselScheduleResponse response = vesselScheduleService.createSchedule(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<VesselScheduleResponse>> listSchedules(
            @RequestHeader(value = "X-User-Role", required = false) String role) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(vesselScheduleService.listSchedules());
    }

    @GetMapping("/{id}")
    public ResponseEntity<VesselScheduleResponse> getSchedule(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable Long id) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(vesselScheduleService.getSchedule(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<VesselScheduleResponse> updateSchedule(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable Long id,
            @Valid @RequestBody VesselScheduleRequest request) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(vesselScheduleService.updateSchedule(id, request));
    }

    @PostMapping("/{id}/assign-container")
    public ResponseEntity<AssignContainerResponse> assignContainer(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable Long id,
            @Valid @RequestBody AssignContainerRequest request) {
        requireAgentOrAdmin(role);
        AssignContainerResponse response = vesselScheduleService.assignContainer(id, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @DeleteMapping("/{id}/assignments/{containerNumber}")
    public ResponseEntity<Void> unassignContainer(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable Long id,
            @PathVariable String containerNumber) {
        requireAgentOrAdmin(role);
        vesselScheduleService.unassignContainer(id, containerNumber);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSchedule(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable Long id) {
        requireAgentOrAdmin(role);
        vesselScheduleService.deleteSchedule(id);
        return ResponseEntity.noContent().build();
    }

    private static void requireAgentOrAdmin(String role) {
        if (role == null) {
            throw new PlanningAccessException("Role is required");
        }
        String normalized = role.trim().toUpperCase();
        if (!"AGENT".equals(normalized) && !"ADMIN".equals(normalized)) {
            throw new PlanningAccessException("Access denied");
        }
    }
}
