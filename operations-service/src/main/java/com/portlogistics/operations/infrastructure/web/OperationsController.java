package com.portlogistics.operations.infrastructure.web;

import com.portlogistics.operations.application.dto.*;
import com.portlogistics.operations.application.service.ContainerTrackingService;
import com.portlogistics.operations.application.service.TerminalOperationsService;
import com.portlogistics.operations.application.dto.OperationsEventDto;
import com.portlogistics.operations.application.service.YardSlotService;
import com.portlogistics.operations.infrastructure.persistence.VesselEntity;
import com.portlogistics.operations.infrastructure.persistence.VesselRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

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
    private final YardSlotService yardSlotService;
    private final OperationsEventBroadcaster eventBroadcaster;
    private final VesselRepository vesselRepository;

    public OperationsController(TerminalOperationsService terminalOperationsService,
                                ContainerTrackingService containerTrackingService,
                                YardSlotService yardSlotService,
                                OperationsEventBroadcaster eventBroadcaster,
                                VesselRepository vesselRepository) {
        this.terminalOperationsService = terminalOperationsService;
        this.containerTrackingService = containerTrackingService;
        this.yardSlotService = yardSlotService;
        this.eventBroadcaster = eventBroadcaster;
        this.vesselRepository = vesselRepository;
    }

    @GetMapping("/vessels")
    public ResponseEntity<List<VesselListItemDto>> listVessels() {
        List<VesselListItemDto> list = vesselRepository.findAll().stream()
                .map(this::toVesselListItem)
                .collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }

    private VesselListItemDto toVesselListItem(VesselEntity v) {
        VesselListItemDto dto = new VesselListItemDto();
        dto.setId(v.getId());
        dto.setVesselName(v.getVesselName());
        dto.setImoNumber(v.getImoNumber());
        dto.setVoyageNumber(v.getVoyageNumber());
        dto.setStatus(v.getStatus() != null ? v.getStatus().name() : null);
        return dto;
    }

    @GetMapping("/yard-slots")
    public ResponseEntity<List<YardSlotResponse>> getYardSlots() {
        return ResponseEntity.ok(yardSlotService.getAllSlots());
    }

    @GetMapping("/containers/search")
    public ResponseEntity<ContainerTrackingResponse> containerSearch(
            @RequestParam String containerNumber) {
        return ResponseEntity.ok(containerTrackingService.searchByContainerNumber(containerNumber));
    }

    @PostMapping("/gate-in")
    public ResponseEntity<GateInResponse> gateIn(@Valid @RequestBody GateInRequest request) {
        GateInResponse response = terminalOperationsService.gateIn(request);
        eventBroadcaster.broadcast(OperationsEventDto.gateIn(
                response.getContainerNumber(),
                response.getContainerId(),
                response.getSlotCode()));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/assign-container-to-vessel")
    public ResponseEntity<AssignContainerToVesselResponse> assignContainerToVessel(
            @Valid @RequestBody AssignContainerToVesselRequest request) {
        AssignContainerToVesselResponse response = terminalOperationsService.assignContainerToVessel(request);
        eventBroadcaster.broadcast(OperationsEventDto.assign(
                request.getContainerNumber(),
                response.getContainerId(),
                response.getAssignmentType() != null ? response.getAssignmentType().name() : null));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/move-container")
    public ResponseEntity<MoveContainerResponse> moveContainer(@Valid @RequestBody MoveContainerRequest request) {
        MoveContainerResponse response = terminalOperationsService.moveContainer(request);
        eventBroadcaster.broadcast(OperationsEventDto.move(
                response.getContainerNumber(),
                response.getContainerId(),
                response.getMovementType() != null ? response.getMovementType().name() : null,
                response.getFromSlotCode(),
                response.getToSlotCode()));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/gate-out")
    public ResponseEntity<GateOutResponse> gateOut(@Valid @RequestBody GateOutRequest request) {
        GateOutResponse response = terminalOperationsService.gateOut(request);
        eventBroadcaster.broadcast(OperationsEventDto.gateOut(
                response.getContainerNumber(),
                response.getContainerId()));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
