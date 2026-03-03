package com.portlogistics.planning.infrastructure.web;

import com.portlogistics.planning.application.dto.*;
import com.portlogistics.planning.application.service.VesselScheduleService;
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
    public ResponseEntity<VesselScheduleResponse> createSchedule(@Valid @RequestBody VesselScheduleRequest request) {
        VesselScheduleResponse response = vesselScheduleService.createSchedule(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<VesselScheduleResponse>> listSchedules() {
        return ResponseEntity.ok(vesselScheduleService.listSchedules());
    }

    @GetMapping("/{id}")
    public ResponseEntity<VesselScheduleResponse> getSchedule(@PathVariable Long id) {
        return ResponseEntity.ok(vesselScheduleService.getSchedule(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<VesselScheduleResponse> updateSchedule(
            @PathVariable Long id,
            @Valid @RequestBody VesselScheduleRequest request) {
        return ResponseEntity.ok(vesselScheduleService.updateSchedule(id, request));
    }

    @PostMapping("/{id}/assign-container")
    public ResponseEntity<AssignContainerResponse> assignContainer(
            @PathVariable Long id,
            @Valid @RequestBody AssignContainerRequest request) {
        AssignContainerResponse response = vesselScheduleService.assignContainer(id, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @DeleteMapping("/{id}/assignments/{containerNumber}")
    public ResponseEntity<Void> unassignContainer(
            @PathVariable Long id,
            @PathVariable String containerNumber) {
        vesselScheduleService.unassignContainer(id, containerNumber);
        return ResponseEntity.noContent().build();
    }
}
