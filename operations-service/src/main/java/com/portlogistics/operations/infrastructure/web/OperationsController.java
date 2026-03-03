package com.portlogistics.operations.infrastructure.web;

import com.portlogistics.operations.application.dto.*;
import com.portlogistics.operations.application.service.ContainerTrackingService;
import com.portlogistics.operations.application.service.TerminalOperationsService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Action-driven terminal endpoints. Each action creates Movement records and updates
 * container/slot/assignment state. No generic CRUD or status updates exposed.
 * Gateway strips /api/operations so paths here are relative to service root.
 */
@RestController
@RequestMapping
public class OperationsController {

    private final TerminalOperationsService terminalOperationsService;
    private final ContainerTrackingService containerTrackingService;

    public OperationsController(TerminalOperationsService terminalOperationsService,
                                ContainerTrackingService containerTrackingService) {
        this.terminalOperationsService = terminalOperationsService;
        this.containerTrackingService = containerTrackingService;
    }

    @GetMapping("/containers/search")
    public ResponseEntity<ContainerTrackingResponse> containerSearch(
            @RequestParam String containerNumber) {
        return ResponseEntity.ok(containerTrackingService.searchByContainerNumber(containerNumber));
    }

    @PostMapping("/gate-in")
    public ResponseEntity<GateInResponse> gateIn(@Valid @RequestBody GateInRequest request) {
        GateInResponse response = terminalOperationsService.gateIn(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/assign-container-to-vessel")
    public ResponseEntity<AssignContainerToVesselResponse> assignContainerToVessel(
            @Valid @RequestBody AssignContainerToVesselRequest request) {
        AssignContainerToVesselResponse response = terminalOperationsService.assignContainerToVessel(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/move-container")
    public ResponseEntity<MoveContainerResponse> moveContainer(@Valid @RequestBody MoveContainerRequest request) {
        MoveContainerResponse response = terminalOperationsService.moveContainer(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/gate-out")
    public ResponseEntity<GateOutResponse> gateOut(@Valid @RequestBody GateOutRequest request) {
        GateOutResponse response = terminalOperationsService.gateOut(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
