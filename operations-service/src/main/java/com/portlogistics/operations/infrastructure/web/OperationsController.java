package com.portlogistics.operations.infrastructure.web;

import com.portlogistics.operations.application.dto.*;
import com.portlogistics.operations.application.service.AllMovementsService;
import com.portlogistics.operations.application.service.ContainerTrackingService;
import com.portlogistics.operations.application.service.TerminalOperationsService;
import com.portlogistics.operations.application.service.ClientPortalService;
import com.portlogistics.operations.application.dto.OperationsEventDto;
import com.portlogistics.operations.application.service.VesselService;
import com.portlogistics.operations.application.service.YardSlotService;
import com.portlogistics.operations.application.service.GovernancePolicyService;
import com.portlogistics.operations.application.service.AgentOperationsService;
import com.portlogistics.operations.application.service.NotificationService;
import com.portlogistics.operations.application.service.EtaPredictionService;
import com.portlogistics.operations.application.service.AutoEtaHookService;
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
    private final ClientPortalService clientPortalService;
    private final GovernancePolicyService governancePolicyService;
    private final AgentOperationsService agentOperationsService;
    private final NotificationService notificationService;
    private final EtaPredictionService etaPredictionService;
    private final AutoEtaHookService autoEtaHookService;

    public OperationsController(TerminalOperationsService terminalOperationsService,
                                ContainerTrackingService containerTrackingService,
                                AllMovementsService allMovementsService,
                                YardSlotService yardSlotService,
                                OperationsEventBroadcaster eventBroadcaster,
                                VesselRepository vesselRepository,
                                VesselService vesselService,
                                ClientPortalService clientPortalService,
                                GovernancePolicyService governancePolicyService,
                                AgentOperationsService agentOperationsService,
                                NotificationService notificationService,
                                EtaPredictionService etaPredictionService,
                                AutoEtaHookService autoEtaHookService) {
        this.terminalOperationsService = terminalOperationsService;
        this.containerTrackingService = containerTrackingService;
        this.allMovementsService = allMovementsService;
        this.yardSlotService = yardSlotService;
        this.eventBroadcaster = eventBroadcaster;
        this.vesselRepository = vesselRepository;
        this.vesselService = vesselService;
        this.clientPortalService = clientPortalService;
        this.governancePolicyService = governancePolicyService;
        this.agentOperationsService = agentOperationsService;
        this.notificationService = notificationService;
        this.etaPredictionService = etaPredictionService;
        this.autoEtaHookService = autoEtaHookService;
    }

    @GetMapping("/vessels")
    public ResponseEntity<List<VesselListItemDto>> listVessels(
            @RequestHeader(value = "X-User-Role", required = false) String role) {
        requireAgentOrAdmin(role);
        List<VesselListItemDto> list = vesselRepository.findAll().stream()
                .map(this::toVesselListItem)
                .collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/vessels/{id}")
    public ResponseEntity<VesselDetailDto> getVessel(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable Long id) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(vesselService.getById(id));
    }

    @PostMapping("/vessels")
    public ResponseEntity<VesselListItemDto> createVessel(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody VesselRequest request) {
        requireAgentOrAdmin(role);
        return ResponseEntity.status(HttpStatus.CREATED).body(vesselService.create(request));
    }

    @PutMapping("/vessels/{id}")
    public ResponseEntity<VesselListItemDto> updateVessel(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable Long id,
            @Valid @RequestBody VesselRequest request) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(vesselService.update(id, request));
    }

    @DeleteMapping("/vessels/{id}")
    public ResponseEntity<Void> deleteVessel(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable Long id) {
        requireAgentOrAdmin(role);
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
        requireAuthenticatedRole(role);
        return ResponseEntity.ok(yardSlotService.getAllSlots(resolveClientScopeId(role, clientIdHeader)));
    }

    @PostMapping("/yard-slots")
    public ResponseEntity<YardSlotResponse> createYardSlot(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody com.portlogistics.operations.application.dto.CreateSlotRequest request) {
        requireAgentOrAdmin(role);
        return ResponseEntity.status(HttpStatus.CREATED).body(yardSlotService.createSlot(request));
    }

    @PatchMapping("/yard-slots/{id}")
    public ResponseEntity<YardSlotResponse> updateYardSlotStatus(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable Long id,
            @Valid @RequestBody com.portlogistics.operations.application.dto.UpdateSlotStatusRequest request) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(yardSlotService.updateSlotStatus(id, request));
    }

    @DeleteMapping("/yard-slots/{id}")
    public ResponseEntity<Void> deleteYardSlot(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable Long id) {
        requireAgentOrAdmin(role);
        yardSlotService.deleteSlot(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/containers/search")
    public ResponseEntity<ContainerTrackingResponse> containerSearch(
            @RequestParam String containerNumber,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        requireAuthenticatedRole(role);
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
        requireAuthenticatedRole(role);
        Instant fromInst = parseInstant(from);
        Instant toInst = parseInstant(to);
        MovementType movementType = parseMovementType(type);
        return ResponseEntity.ok(allMovementsService.findAll(
                fromInst, toInst, movementType, page, size, resolveClientScopeId(role, clientIdHeader)));
    }

    @PostMapping("/eta/predict-eta")
    public ResponseEntity<PredictEtaResponseDto> predictEta(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody PredictEtaRequestDto request) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(etaPredictionService.predict(request));
    }

    @GetMapping("/client/alerts")
    public ResponseEntity<List<ClientAlertDto>> getClientAlerts(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        Long clientId = requireClientScopeId(role, clientIdHeader);
        return ResponseEntity.ok(clientPortalService.getAlerts(clientId));
    }

    @PostMapping("/client/requests")
    public ResponseEntity<ClientRequestDto> createClientRequest(
            @RequestHeader(value = "X-Auth-Username", required = false) String username,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader,
            @Valid @RequestBody CreateClientRequestDto request) {
        Long clientId = requireClientScopeId(role, clientIdHeader);
        ClientRequestDto created = clientPortalService.createRequest(clientId, username != null ? username : "client", request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/client/requests")
    public ResponseEntity<List<ClientRequestDto>> getClientRequests(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        Long clientId = requireClientScopeId(role, clientIdHeader);
        return ResponseEntity.ok(clientPortalService.listRequests(clientId));
    }

    @GetMapping("/client/requests/{id}")
    public ResponseEntity<ClientRequestDto> getClientRequest(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        Long clientId = requireClientScopeId(role, clientIdHeader);
        return ResponseEntity.ok(clientPortalService.getRequest(clientId, id));
    }

    @DeleteMapping("/client/requests/{id}")
    public ResponseEntity<ClientRequestDto> cancelClientRequest(
            @PathVariable Long id,
            @RequestHeader(value = "X-Auth-Username", required = false) String username,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        Long clientId = requireClientScopeId(role, clientIdHeader);
        return ResponseEntity.ok(clientPortalService.cancelRequest(clientId, id, username != null ? username : "client"));
    }

    @GetMapping("/agent/requests")
    public ResponseEntity<List<ClientRequestDto>> getAgentRequests(
            @RequestHeader(value = "X-User-Role", required = false) String role) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(clientPortalService.listAllRequests());
    }

    @PatchMapping("/agent/requests/{id}/status")
    public ResponseEntity<ClientRequestDto> updateAgentRequestStatus(
            @PathVariable Long id,
            @RequestHeader(value = "X-Auth-Username", required = false) String username,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody UpdateClientRequestStatusDto body) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(clientPortalService.updateRequestStatus(id, body, username != null ? username : "agent"));
    }

    @GetMapping("/agent/operations/issues")
    public ResponseEntity<List<AgentOperationIssueDto>> getFailedOrBlockedOperations(
            @RequestHeader(value = "X-User-Role", required = false) String role) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(agentOperationsService.getFailedOrBlockedOperations());
    }

    @GetMapping("/agent/operations/overdue")
    public ResponseEntity<List<OverdueContainerDto>> getOverdueContainers(
            @RequestHeader(value = "X-User-Role", required = false) String role) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(agentOperationsService.getOverdueContainers());
    }

    @GetMapping("/agent/operations/relocate-suggestions")
    public ResponseEntity<List<BulkRelocateSuggestionDto>> getRelocateSuggestions(
            @RequestHeader(value = "X-User-Role", required = false) String role) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(agentOperationsService.getBulkRelocateSuggestions());
    }

    @PostMapping("/agent/operations/bulk-assign-vessel")
    public ResponseEntity<BulkAssignVesselResultDto> bulkAssignVessel(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody BulkAssignVesselRequestDto request) {
        requireAgentOrAdmin(role);
        return ResponseEntity.ok(agentOperationsService.bulkAssignVessel(request));
    }

    @PostMapping("/agent/exceptions/slot-conflict/resolve")
    public ResponseEntity<Void> resolveSlotConflict(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody ResolveSlotConflictRequestDto request) {
        requireAgentOrAdmin(role);
        agentOperationsService.resolveSlotConflict(request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/agent/exceptions/missing-client-link/resolve")
    public ResponseEntity<Void> resolveMissingClientLink(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody ResolveMissingClientLinkRequestDto request) {
        requireAgentOrAdmin(role);
        agentOperationsService.resolveMissingClientLink(request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/agent/exceptions/invalid-movement-state/resolve")
    public ResponseEntity<Void> resolveInvalidMovementState(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody ResolveInvalidMovementStateRequestDto request) {
        requireAgentOrAdmin(role);
        agentOperationsService.resolveInvalidMovementState(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/policies")
    public ResponseEntity<GovernancePolicyDto> getGovernancePolicy(
            @RequestHeader(value = "X-User-Role", required = false) String role) {
        requireAdmin(role);
        return ResponseEntity.ok(governancePolicyService.getPolicy());
    }

    @PutMapping("/admin/policies")
    public ResponseEntity<GovernancePolicyDto> updateGovernancePolicy(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody GovernancePolicyDto request) {
        requireAdmin(role);
        return ResponseEntity.ok(governancePolicyService.updatePolicy(request));
    }

    @GetMapping("/notifications")
    public ResponseEntity<List<NotificationDto>> getNotifications(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        if (role == null || role.isBlank()) {
            throw new com.portlogistics.operations.domain.InvalidOperationException("Role is required");
        }
        return ResponseEntity.ok(notificationService.listForUser(role, resolveClientScopeId(role, clientIdHeader)));
    }

    @PatchMapping("/notifications/{id}/read")
    public ResponseEntity<NotificationDto> markNotificationRead(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        if (role == null || role.isBlank()) {
            throw new com.portlogistics.operations.domain.InvalidOperationException("Role is required");
        }
        return ResponseEntity.ok(notificationService.markAsRead(id, role, resolveClientScopeId(role, clientIdHeader)));
    }

    @PatchMapping("/notifications/read-all")
    public ResponseEntity<Void> markAllNotificationsRead(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @RequestHeader(value = "X-Client-Id", required = false) String clientIdHeader) {
        if (role == null || role.isBlank()) {
            throw new com.portlogistics.operations.domain.InvalidOperationException("Role is required");
        }
        notificationService.markAllAsRead(role, resolveClientScopeId(role, clientIdHeader));
        return ResponseEntity.noContent().build();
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
    public ResponseEntity<GateInResponse> gateIn(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody GateInRequest request) {
        requireAgentOrAdmin(role);
        GateInResponse response = terminalOperationsService.gateIn(request);
        eventBroadcaster.broadcast(OperationsEventDto.gateIn(
                response.getContainerNumber(),
                response.getContainerId(),
                response.getSlotCode()));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/assign-container-to-vessel")
    public ResponseEntity<AssignContainerToVesselResponse> assignContainerToVessel(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody AssignContainerToVesselRequest request) {
        requireAgentOrAdmin(role);
        AssignContainerToVesselResponse response = terminalOperationsService.assignContainerToVessel(request);
        autoEtaHookService.enrichAssignmentWithAutoEta(response);
        eventBroadcaster.broadcast(OperationsEventDto.assign(
                request.getContainerNumber(),
                response.getContainerId(),
                response.getAssignmentType() != null ? response.getAssignmentType().name() : null));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/move-container")
    public ResponseEntity<MoveContainerResponse> moveContainer(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody MoveContainerRequest request) {
        requireAgentOrAdmin(role);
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
    public ResponseEntity<GateOutResponse> gateOut(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @Valid @RequestBody GateOutRequest request) {
        requireAgentOrAdmin(role);
        GateOutResponse response = terminalOperationsService.gateOut(request);
        eventBroadcaster.broadcast(OperationsEventDto.gateOut(
                response.getContainerNumber(),
                response.getContainerId()));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PatchMapping("/containers/{containerNumber}")
    public ResponseEntity<ContainerTrackingResponse> updateContainer(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable String containerNumber,
            @Valid @RequestBody com.portlogistics.operations.application.dto.UpdateContainerRequest request) {
        requireAgentOrAdmin(role);
        terminalOperationsService.updateContainer(containerNumber, request);
        return ResponseEntity.ok(containerTrackingService.searchByContainerNumber(containerNumber, null));
    }

    @DeleteMapping("/containers/{containerNumber}")
    public ResponseEntity<Void> deleteContainer(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable String containerNumber) {
        requireAgentOrAdmin(role);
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

    private static Long requireClientScopeId(String role, String clientIdHeader) {
        Long clientId = resolveClientScopeId(role, clientIdHeader);
        if (clientId == null) {
            throw new com.portlogistics.operations.domain.InvalidOperationException("Client scope is required");
        }
        return clientId;
    }

    private static void requireAgentOrAdmin(String role) {
        if (role == null) {
            throw new com.portlogistics.operations.domain.InvalidOperationException("Role is required");
        }
        String normalized = role.trim().toUpperCase();
        if (!"AGENT".equals(normalized) && !"ADMIN".equals(normalized)) {
            throw new com.portlogistics.operations.domain.InvalidOperationException("Access denied");
        }
    }

    private static void requireAuthenticatedRole(String role) {
        if (role == null || role.trim().isBlank()) {
            throw new com.portlogistics.operations.domain.InvalidOperationException("Role is required");
        }
    }

    private static void requireAdmin(String role) {
        if (role == null || !"ADMIN".equalsIgnoreCase(role.trim())) {
            throw new com.portlogistics.operations.domain.InvalidOperationException("Admin access required");
        }
    }
}
