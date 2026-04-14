package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.*;
import com.portlogistics.operations.domain.AssignmentType;
import com.portlogistics.operations.domain.ContainerStatus;
import com.portlogistics.operations.domain.InvalidOperationException;
import com.portlogistics.operations.domain.MovementStatus;
import com.portlogistics.operations.domain.SlotStatus;
import com.portlogistics.operations.infrastructure.persistence.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class AgentOperationsService {
    private final ContainerRepository containerRepository;
    private final MovementRepository movementRepository;
    private final LocationSlotRepository locationSlotRepository;
    private final ClientRepository clientRepository;
    private final GovernancePolicyService governancePolicyService;
    private final TerminalOperationsService terminalOperationsService;

    public AgentOperationsService(
            ContainerRepository containerRepository,
            MovementRepository movementRepository,
            LocationSlotRepository locationSlotRepository,
            ClientRepository clientRepository,
            GovernancePolicyService governancePolicyService,
            TerminalOperationsService terminalOperationsService
    ) {
        this.containerRepository = containerRepository;
        this.movementRepository = movementRepository;
        this.locationSlotRepository = locationSlotRepository;
        this.clientRepository = clientRepository;
        this.governancePolicyService = governancePolicyService;
        this.terminalOperationsService = terminalOperationsService;
    }

    @Transactional(readOnly = true)
    public List<AgentOperationIssueDto> getFailedOrBlockedOperations() {
        List<AgentOperationIssueDto> result = new ArrayList<>();

        for (MovementEntity m : movementRepository.findByStatus(MovementStatus.FAILED)) {
            AgentOperationIssueDto item = new AgentOperationIssueDto();
            item.setType("FAILED_MOVEMENT");
            item.setSeverity("HIGH");
            item.setContainerNumber(m.getContainer() != null ? m.getContainer().getContainerNumber() : null);
            item.setReference("MOV-" + m.getId());
            item.setDetails("Movement marked FAILED (" + m.getMovementType() + ")");
            item.setSuggestedAction("Resolve invalid movement state");
            result.add(item);
        }

        for (LocationSlotEntity slot : locationSlotRepository.findByStatus(SlotStatus.BLOCKED)) {
            if (slot.getCurrentContainer() == null) continue;
            AgentOperationIssueDto item = new AgentOperationIssueDto();
            item.setType("BLOCKED_SLOT");
            item.setSeverity("MEDIUM");
            item.setContainerNumber(slot.getCurrentContainer().getContainerNumber());
            item.setReference("SLOT-" + slot.getSlotCode());
            item.setDetails("Container in blocked slot " + slot.getSlotCode());
            item.setSuggestedAction("Relocate container from blocked slot");
            result.add(item);
        }

        return result;
    }

    @Transactional(readOnly = true)
    public List<OverdueContainerDto> getOverdueContainers() {
        GovernancePolicyDto policy = governancePolicyService.getPolicy();
        int thresholdHours = policy.getMaxDwellThresholdHours() != null ? policy.getMaxDwellThresholdHours() : 72;
        Instant now = Instant.now();

        return containerRepository.findAll().stream()
                .filter(c -> c.getReceivedAt() != null)
                .filter(c -> c.getStatus() != ContainerStatus.GATED_OUT)
                .map(c -> {
                    long dwell = Duration.between(c.getReceivedAt(), now).toHours();
                    if (dwell < thresholdHours) return null;
                    OverdueContainerDto dto = new OverdueContainerDto();
                    dto.setContainerId(c.getId());
                    dto.setContainerNumber(c.getContainerNumber());
                    dto.setStatus(c.getStatus() != null ? c.getStatus().name() : null);
                    dto.setReceivedAt(c.getReceivedAt());
                    dto.setDwellHours(dwell);
                    dto.setCurrentSlotCode(c.getCurrentLocationSlot() != null ? c.getCurrentLocationSlot().getSlotCode() : null);
                    return dto;
                })
                .filter(x -> x != null)
                .sorted(Comparator.comparing(OverdueContainerDto::getDwellHours).reversed())
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BulkRelocateSuggestionDto> getBulkRelocateSuggestions() {
        List<BulkRelocateSuggestionDto> suggestions = new ArrayList<>();
        List<LocationSlotEntity> freeSlots = locationSlotRepository.findByStatus(SlotStatus.FREE);

        for (LocationSlotEntity slot : locationSlotRepository.findByStatus(SlotStatus.BLOCKED)) {
            ContainerEntity c = slot.getCurrentContainer();
            if (c == null) continue;
            LocationSlotEntity target = freeSlots.stream()
                    .filter(s -> s.getZone().equals(slot.getZone()))
                    .findFirst()
                    .orElse(freeSlots.stream().findFirst().orElse(null));
            if (target == null) continue;

            BulkRelocateSuggestionDto dto = new BulkRelocateSuggestionDto();
            dto.setContainerId(c.getId());
            dto.setContainerNumber(c.getContainerNumber());
            dto.setFromSlotCode(slot.getSlotCode());
            dto.setToSlotCode(target.getSlotCode());
            dto.setReason("Source slot is BLOCKED");
            suggestions.add(dto);
        }

        return suggestions;
    }

    @Transactional
    public BulkAssignVesselResultDto bulkAssignVessel(BulkAssignVesselRequestDto request) {
        BulkAssignVesselResultDto result = new BulkAssignVesselResultDto();
        result.setRequested(request.getContainerNumbers().size());

        for (String number : request.getContainerNumbers()) {
            try {
                AssignContainerToVesselRequest one = new AssignContainerToVesselRequest();
                one.setContainerNumber(number);
                one.setVesselId(request.getVesselId());
                one.setAssignmentType(AssignmentType.LOAD);
                terminalOperationsService.assignContainerToVessel(one);
                result.setAssigned(result.getAssigned() + 1);
            } catch (RuntimeException ex) {
                result.setFailed(result.getFailed() + 1);
                result.getErrors().add(number + ": " + ex.getMessage());
            }
        }

        return result;
    }

    @Transactional
    public void resolveSlotConflict(ResolveSlotConflictRequestDto request) {
        ContainerEntity container = containerRepository.findByContainerNumber(request.getContainerNumber().trim())
                .orElseThrow(() -> new InvalidOperationException("Container not found: " + request.getContainerNumber()));
        LocationSlotEntity target = locationSlotRepository.findBySlotCode(request.getTargetSlotCode().trim())
                .orElseThrow(() -> new InvalidOperationException("Target slot not found: " + request.getTargetSlotCode()));

        if (target.getStatus() != SlotStatus.FREE) {
            throw new InvalidOperationException("Target slot is not FREE");
        }

        LocationSlotEntity current = container.getCurrentLocationSlot();
        if (current != null) {
            current.setStatus(SlotStatus.FREE);
            locationSlotRepository.save(current);
        }

        container.setCurrentLocationSlot(target);
        container.setStatus(ContainerStatus.IN_YARD);
        target.setStatus(SlotStatus.OCCUPIED);
        locationSlotRepository.save(target);
        containerRepository.save(container);
    }

    @Transactional
    public void resolveMissingClientLink(ResolveMissingClientLinkRequestDto request) {
        ContainerEntity container = containerRepository.findByContainerNumber(request.getContainerNumber().trim())
                .orElseThrow(() -> new InvalidOperationException("Container not found: " + request.getContainerNumber()));
        ClientEntity client = clientRepository.findById(request.getClientId())
                .orElseThrow(() -> new InvalidOperationException("Client not found: " + request.getClientId()));
        container.setClient(client);
        containerRepository.save(container);
    }

    @Transactional
    public void resolveInvalidMovementState(ResolveInvalidMovementStateRequestDto request) {
        MovementEntity movement = movementRepository.findById(request.getMovementId())
                .orElseThrow(() -> new InvalidOperationException("Movement not found: " + request.getMovementId()));
        movement.setStatus(request.getTargetStatus());
        if (request.getTargetStatus() == MovementStatus.COMPLETED && movement.getCompletedAt() == null) {
            movement.setCompletedAt(Instant.now());
        }
        movementRepository.save(movement);
    }
}
