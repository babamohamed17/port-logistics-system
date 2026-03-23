package com.portlogistics.operations.infrastructure.web;

import com.portlogistics.operations.application.dto.*;
import com.portlogistics.operations.application.service.AllMovementsService;
import com.portlogistics.operations.application.service.ContainerTrackingService;
import com.portlogistics.operations.application.service.TerminalOperationsService;
import com.portlogistics.operations.application.dto.OperationsEventDto;
import com.portlogistics.operations.application.service.VesselService;
import com.portlogistics.operations.application.service.YardSlotService;
import com.portlogistics.operations.infrastructure.persistence.VesselEntity;
import com.portlogistics.operations.infrastructure.persistence.VesselRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

import com.portlogistics.operations.domain.MovementType;
import org.springframework.data.domain.Page;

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
    private final AllMovementsService allMovementsService;
    private final YardSlotService yardSlotService;
    private final OperationsEventBroadcaster eventBroadcaster;
    private final VesselRepository vesselRepository;
    private final VesselService vesselService;

    public OperationsController(TerminalOperationsService terminalOperationsService,
                                ContainerTrackingService containerTrackingService,
                                AllMovementsService allMovementsService,
                                YardSlotService yardSlotService,
                                OperationsEventBroadcaster eventBroadcaster,
                                VesselRepository vesselRepository,
                                VesselService vesselService) {
        this.terminalOperationsService = terminalOperationsService;
        this.containerTrackingService = containerTrackingService;
        this.allMovementsService = allMovementsService;
        this.yardSlotService = yardSlotService;
        this.eventBroadcaster = eventBroadcaster;
        this.vesselRepository = vesselRepository;
        this.vesselService = vesselService;
    }

    @GetMapping("/vessels")
    public ResponseEntity<List<VesselListItemDto>> listVessels() {
        List<VesselListItemDto> list = vesselRepository.findAll().stream()
                .map(this::toVesselListItem)
                .collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/vessels/{id}")
    public ResponseEntity<VesselDetailDto> getVessel(@PathVariable Long id) {
        return ResponseEntity.ok(vesselService.getById(id));
    }

    @PostMapping("/vessels")
    public ResponseEntity<VesselListItemDto> createVessel(@Valid @RequestBody VesselRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(vesselService.create(request));
    }

    @PutMapping("/vessels/{id}")
    public ResponseEntity<VesselListItemDto> updateVessel(
            @PathVariable Long id,
            @Valid @RequestBody VesselRequest request) {
        return ResponseEntity.ok(vesselService.update(id, request));
    }

    @DeleteMapping("/vessels/{id}")
    public ResponseEntity<Void> deleteVessel(@PathVariable Long id) {
        vesselService.delete(id);
        return ResponseEntity.noContent().build();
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
    public ResponseEntity<List<YardSlotResponse>> getYardSlots(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        return ResponseEntity.ok(yardSlotService.getAllSlots(resolveClientScopeId(role, clientIdHeader)));
    }

    @PostMapping("/yard-slots")
    public ResponseEntity<YardSlotResponse> createYardSlot(@Valid @RequestBody com.portlogistics.operations.application.dto.CreateSlotRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(yardSlotService.createSlot(request));
    }

    @PatchMapping("/yard-slots/{id}")
    public ResponseEntity<YardSlotResponse> updateYardSlotStatus(
            @PathVariable Long id,
            @Valid @RequestBody com.portlogistics.operations.application.dto.UpdateSlotStatusRequest request) {
        return ResponseEntity.ok(yardSlotService.updateSlotStatus(id, request));
    }

    @DeleteMapping("/yard-slots/{id}")
    public ResponseEntity<Void> deleteYardSlot(@PathVariable Long id) {
        yardSlotService.deleteSlot(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/containers/search")
    public ResponseEntity<ContainerTrackingResponse> containerSearch(
            @RequestParam String containerNumber,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        return ResponseEntity.ok(containerTrackingService.searchByContainerNumber(
                containerNumber, resolveClientScopeId(role, clientIdHeader)));
    }

    @GetMapping("/movements")
    public ResponseEntity<Page<MovementListItemDto>> listAllMovements(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        Instant fromInst = parseInstant(from);
        Instant toInst = parseInstant(to);
        MovementType movementType = parseMovementType(type);
        return ResponseEntity.ok(allMovementsService.findAll(
                fromInst, toInst, movementType, page, size, resolveClientScopeId(role, clientIdHeader)));
    }

    private static Instant parseInstant(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return Instant.parse(value);
        } catch (Exception e) {
            return null;
        }
    }

    private static MovementType parseMovementType(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return MovementType.valueOf(value.toUpperCase());
        } catch (Exception e) {
            return null;
        }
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

    @PatchMapping("/containers/{containerNumber}")
    public ResponseEntity<ContainerTrackingResponse> updateContainer(
            @PathVariable String containerNumber,
            @Valid @RequestBody com.portlogistics.operations.application.dto.UpdateContainerRequest request) {
        terminalOperationsService.updateContainer(containerNumber, request);
        return ResponseEntity.ok(containerTrackingService.searchByContainerNumber(containerNumber, null));
    }

    @DeleteMapping("/containers/{containerNumber}")
    public ResponseEntity<Void> deleteContainer(@PathVariable String containerNumber) {
        terminalOperationsService.deleteContainer(containerNumber);
        return ResponseEntity.noContent().build();
    }

    private static Long resolveClientScopeId(String role, String clientIdHeader) {
        if (role == null || !"CLIENT".equalsIgnoreCase(role.trim())) {
            return null;
        }
        if (clientIdHeader == null || clientIdHeader.isBlank()) {
            return null;
        }
        try {
            return Long.parseLong(clientIdHeader.trim());
        } catch (NumberFormatException ignored) {
            return null;
        }
    }
}
