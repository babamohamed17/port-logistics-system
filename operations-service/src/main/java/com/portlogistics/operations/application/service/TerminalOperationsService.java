package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.*;
import com.portlogistics.operations.domain.*;
import com.portlogistics.operations.infrastructure.persistence.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Orchestrates terminal workflow actions: each action creates Movement records,
 * updates container/slot/assignment state, and maintains full history.
 * No generic CRUD status updates exposed.
 */
@Service
public class TerminalOperationsService {

    private final ContainerRepository containerRepository;
    private final MovementRepository movementRepository;
    private final LocationSlotRepository locationSlotRepository;
    private final AssignmentRepository assignmentRepository;
    private final VesselRepository vesselRepository;
    private final ClientRepository clientRepository;

    public TerminalOperationsService(ContainerRepository containerRepository,
                                    MovementRepository movementRepository,
                                    LocationSlotRepository locationSlotRepository,
                                    AssignmentRepository assignmentRepository,
                                    VesselRepository vesselRepository,
                                    ClientRepository clientRepository) {
        this.containerRepository = containerRepository;
        this.movementRepository = movementRepository;
        this.locationSlotRepository = locationSlotRepository;
        this.assignmentRepository = assignmentRepository;
        this.vesselRepository = vesselRepository;
        this.clientRepository = clientRepository;
    }

    @Transactional
    public GateInResponse gateIn(GateInRequest request) {
        Instant now = Instant.now();
        ContainerEntity container = containerRepository.findByContainerNumber(request.getContainerNumber())
                .orElse(null);

        if (container != null) {
            if (container.getStatus() == ContainerStatus.GATED_OUT) {
                // Re-entry: treat as new receipt
                container.setStatus(ContainerStatus.RECEIVED);
                container.setReceivedAt(now);
                container.setCurrentLocationSlot(null);
            } else if (container.getStatus() != ContainerStatus.RECEIVED && container.getStatus() != ContainerStatus.IN_YARD) {
                throw new InvalidOperationException(
                        "Container " + request.getContainerNumber() + " is already at terminal with status " + container.getStatus());
            }
        } else {
            container = new ContainerEntity();
            container.setContainerNumber(request.getContainerNumber());
            container.setSize(request.getSize() != null ? request.getSize() : "40");
            container.setType(request.getType() != null ? request.getType() : "DRY");
            container.setWeightKg(request.getWeightKg());
            container.setOwner(request.getOwner());
            container.setStatus(ContainerStatus.RECEIVED);
            container.setReceivedAt(now);
            container = containerRepository.save(container);
        }
        if (request.getClientId() != null) {
            ClientEntity client = clientRepository.findById(request.getClientId())
                    .orElseThrow(() -> new InvalidOperationException("Client not found: " + request.getClientId()));
            container.setClient(client);
        }
        if (container.getClient() == null && request.getOwner() != null) {
            container.setOwner(request.getOwner());
        }

        LocationSlotEntity toSlot = null;
        if (request.getTargetSlotCode() != null && !request.getTargetSlotCode().isBlank()) {
            toSlot = locationSlotRepository.findBySlotCode(request.getTargetSlotCode())
                    .orElseThrow(() -> new InvalidOperationException("Slot not found: " + request.getTargetSlotCode()));
            assertSlotIsFreeAndUnoccupied(toSlot);
        }

        MovementEntity movement = new MovementEntity();
        movement.setContainer(container);
        movement.setFromSlot(null);
        movement.setToSlot(toSlot);
        movement.setVessel(null);
        movement.setMovementType(MovementType.GATE_IN);
        movement.setStatus(MovementStatus.COMPLETED);
        movement.setPlannedAt(now);
        movement.setStartedAt(now);
        movement.setCompletedAt(now);
        movement = movementRepository.save(movement);

        if (toSlot != null) {
            container.setCurrentLocationSlot(toSlot);
            transitionTo(container, ContainerStatus.IN_YARD, "gate-in to yard slot");
            toSlot.setStatus(SlotStatus.OCCUPIED);
            locationSlotRepository.save(toSlot);
        }
        containerRepository.save(container);

        GateInResponse response = new GateInResponse();
        response.setMovementId(movement.getId());
        response.setContainerId(container.getId());
        response.setContainerNumber(container.getContainerNumber());
        response.setContainerStatus(container.getStatus());
        response.setSlotCode(toSlot != null ? toSlot.getSlotCode() : null);
        return response;
    }

    @Transactional
    public AssignContainerToVesselResponse assignContainerToVessel(AssignContainerToVesselRequest request) {
        ContainerEntity container = resolveContainer(request.getContainerId(), request.getContainerNumber());
        VesselEntity vessel = vesselRepository.findById(request.getVesselId())
                .orElseThrow(() -> new InvalidOperationException("Vessel not found: " + request.getVesselId()));

        if (request.getAssignmentType() != AssignmentType.LOAD && request.getAssignmentType() != AssignmentType.DISCHARGE) {
            throw new InvalidOperationException("assignmentType must be LOAD or DISCHARGE");
        }

        if (request.getAssignmentType() == AssignmentType.LOAD) {
            if (container.getStatus() != ContainerStatus.IN_YARD && container.getStatus() != ContainerStatus.RECEIVED) {
                throw new InvalidOperationException("LOAD assignment requires container in terminal yard flow");
            }
        } else {
            if (container.getStatus() != ContainerStatus.LOADED) {
                throw new InvalidOperationException("DISCHARGE assignment requires container currently loaded");
            }
        }

        AssignmentEntity assignment = new AssignmentEntity();
        assignment.setContainer(container);
        assignment.setVessel(vessel);
        assignment.setAssignmentType(request.getAssignmentType());
        assignment.setStatus(AssignmentStatus.CONFIRMED);
        assignment.setPlannedAt(Instant.now());
        assignment = assignmentRepository.save(assignment);

        transitionTo(container, ContainerStatus.ASSIGNED, "assign-container-to-vessel");
        containerRepository.save(container);

        AssignContainerToVesselResponse response = new AssignContainerToVesselResponse();
        response.setAssignmentId(assignment.getId());
        response.setContainerId(container.getId());
        response.setVesselId(vessel.getId());
        response.setAssignmentType(assignment.getAssignmentType());
        response.setStatus(assignment.getStatus());
        return response;
    }

    @Transactional
    public MoveContainerResponse moveContainer(MoveContainerRequest request) {
        ContainerEntity container = containerRepository.findById(request.getContainerId())
                .orElseThrow(() -> new InvalidOperationException("Container not found: " + request.getContainerId()));

        Instant now = Instant.now();
        MovementEntity movement = new MovementEntity();
        movement.setContainer(container);
        movement.setMovementType(request.getMovementType());
        movement.setPlannedAt(now);
        movement.setStartedAt(now);
        movement.setCompletedAt(now);
        movement.setStatus(MovementStatus.COMPLETED);

        switch (request.getMovementType()) {
            case RELOCATE -> executeRelocate(container, request, movement);
            case LOAD -> executeLoad(container, request, movement);
            case DISCHARGE -> executeDischarge(container, request, movement);
            default -> throw new InvalidOperationException("move-container supports only RELOCATE, LOAD, DISCHARGE");
        }

        movement = movementRepository.save(movement);
        containerRepository.save(container);

        MoveContainerResponse response = new MoveContainerResponse();
        response.setMovementId(movement.getId());
        response.setContainerId(container.getId());
        response.setContainerNumber(container.getContainerNumber());
        response.setMovementType(movement.getMovementType());
        response.setMovementStatus(movement.getStatus());
        response.setContainerStatus(container.getStatus());
        response.setFromSlotCode(movement.getFromSlot() != null ? movement.getFromSlot().getSlotCode() : null);
        response.setToSlotCode(movement.getToSlot() != null ? movement.getToSlot().getSlotCode() : null);
        return response;
    }

    private void executeRelocate(ContainerEntity container, MoveContainerRequest request, MovementEntity movement) {
        if (request.getFromSlotId() == null || request.getToSlotId() == null) {
            throw new InvalidOperationException("RELOCATE requires fromSlotId and toSlotId");
        }
        if (container.getStatus() != ContainerStatus.IN_YARD && container.getStatus() != ContainerStatus.DISCHARGED) {
            throw new InvalidOperationException("RELOCATE requires container to be in yard");
        }
        LocationSlotEntity fromSlot = locationSlotRepository.findById(request.getFromSlotId())
                .orElseThrow(() -> new InvalidOperationException("From slot not found"));
        LocationSlotEntity toSlot = locationSlotRepository.findById(request.getToSlotId())
                .orElseThrow(() -> new InvalidOperationException("To slot not found"));

        assertContainerOccupiesSlot(container, fromSlot);
        assertSlotIsFreeAndUnoccupied(toSlot);

        movement.setFromSlot(fromSlot);
        movement.setToSlot(toSlot);
        movement.setVessel(null);

        fromSlot.setStatus(SlotStatus.FREE);
        toSlot.setStatus(SlotStatus.OCCUPIED);
        container.setCurrentLocationSlot(toSlot);
        transitionTo(container, ContainerStatus.IN_YARD, "relocate");
        locationSlotRepository.save(fromSlot);
        locationSlotRepository.save(toSlot);
    }

    private void executeLoad(ContainerEntity container, MoveContainerRequest request, MovementEntity movement) {
        if (request.getVesselId() == null) {
            throw new InvalidOperationException("LOAD requires vesselId");
        }
        if (container.getStatus() != ContainerStatus.ASSIGNED) {
            throw new InvalidOperationException("LOAD requires ASSIGNED container state");
        }
        VesselEntity vessel = vesselRepository.findById(request.getVesselId())
                .orElseThrow(() -> new InvalidOperationException("Vessel not found"));

        AssignmentEntity assignment = assignmentRepository
                .findFirstByContainerIdAndVesselIdAndAssignmentTypeAndStatusInOrderByCreatedAtDesc(
                        container.getId(), vessel.getId(), AssignmentType.LOAD,
                        List.of(AssignmentStatus.CONFIRMED, AssignmentStatus.IN_PROGRESS))
                .orElseThrow(() -> new InvalidOperationException("No active LOAD assignment for this container and vessel"));

        LocationSlotEntity fromSlot = null;
        if (request.getFromSlotId() != null) {
            fromSlot = locationSlotRepository.findById(request.getFromSlotId())
                    .orElseThrow(() -> new InvalidOperationException("From slot not found"));
        } else if (container.getCurrentLocationSlot() != null) {
            fromSlot = container.getCurrentLocationSlot();
        }
        if (fromSlot == null) {
            throw new InvalidOperationException("Container has no yard position; specify fromSlotId or ensure container is IN_YARD");
        }
        assertContainerOccupiesSlot(container, fromSlot);

        movement.setFromSlot(fromSlot);
        movement.setToSlot(null);
        movement.setVessel(vessel);

        fromSlot.setStatus(SlotStatus.FREE);
        container.setCurrentLocationSlot(null);
        transitionTo(container, ContainerStatus.LOADED, "load");
        assignment.setStatus(AssignmentStatus.IN_PROGRESS);
        assignment.setCompletedAt(Instant.now());
        assignment.setStatus(AssignmentStatus.COMPLETED);
        locationSlotRepository.save(fromSlot);
        assignmentRepository.save(assignment);
    }

    private void executeDischarge(ContainerEntity container, MoveContainerRequest request, MovementEntity movement) {
        if (request.getVesselId() == null || request.getToSlotId() == null) {
            throw new InvalidOperationException("DISCHARGE requires vesselId and toSlotId");
        }
        if (container.getStatus() != ContainerStatus.ASSIGNED && container.getStatus() != ContainerStatus.LOADED) {
            throw new InvalidOperationException("DISCHARGE requires ASSIGNED or LOADED container state");
        }
        VesselEntity vessel = vesselRepository.findById(request.getVesselId())
                .orElseThrow(() -> new InvalidOperationException("Vessel not found"));
        LocationSlotEntity toSlot = locationSlotRepository.findById(request.getToSlotId())
                .orElseThrow(() -> new InvalidOperationException("To slot not found"));

        assertSlotIsFreeAndUnoccupied(toSlot);

        AssignmentEntity assignment = assignmentRepository
                .findFirstByContainerIdAndVesselIdAndAssignmentTypeAndStatusInOrderByCreatedAtDesc(
                        container.getId(), vessel.getId(), AssignmentType.DISCHARGE,
                        List.of(AssignmentStatus.CONFIRMED, AssignmentStatus.IN_PROGRESS))
                .orElse(null);
        if (assignment == null) {
            assignment = new AssignmentEntity();
            assignment.setContainer(container);
            assignment.setVessel(vessel);
            assignment.setAssignmentType(AssignmentType.DISCHARGE);
            assignment.setStatus(AssignmentStatus.CONFIRMED);
            assignment.setPlannedAt(Instant.now());
            assignment = assignmentRepository.save(assignment);
        }

        movement.setFromSlot(null);
        movement.setToSlot(toSlot);
        movement.setVessel(vessel);

        container.setCurrentLocationSlot(toSlot);
        transitionTo(container, ContainerStatus.DISCHARGED, "discharge");
        toSlot.setStatus(SlotStatus.OCCUPIED);
        assignment.setStatus(AssignmentStatus.COMPLETED);
        assignment.setCompletedAt(Instant.now());
        locationSlotRepository.save(toSlot);
        assignmentRepository.save(assignment);
    }

    @Transactional
    public GateOutResponse gateOut(GateOutRequest request) {
        if (!request.hasIdentifier()) {
            throw new InvalidOperationException("Provide containerId or containerNumber");
        }
        ContainerEntity container = resolveContainer(request.getContainerId(), request.getContainerNumber());

        if (container.getStatus() == ContainerStatus.GATED_OUT) {
            throw new InvalidOperationException("Container is already gated out");
        }
        if (container.getStatus() == ContainerStatus.LOADED) {
            throw new InvalidOperationException("Container is on vessel; cannot gate out directly");
        }
        if (container.getStatus() == ContainerStatus.ASSIGNED) {
            throw new InvalidOperationException("Container is assigned; unassign or move it before gate out");
        }

        Instant now = Instant.now();
        LocationSlotEntity fromSlot = container.getCurrentLocationSlot();

        MovementEntity movement = new MovementEntity();
        movement.setContainer(container);
        movement.setFromSlot(fromSlot);
        movement.setToSlot(null);
        movement.setVessel(null);
        movement.setMovementType(MovementType.GATE_OUT);
        movement.setStatus(MovementStatus.COMPLETED);
        movement.setPlannedAt(now);
        movement.setStartedAt(now);
        movement.setCompletedAt(now);
        movement = movementRepository.save(movement);

        container.setCurrentLocationSlot(null);
        transitionTo(container, ContainerStatus.GATED_OUT, "gate-out");
        container.setGatedOutAt(now);
        containerRepository.save(container);

        if (fromSlot != null) {
            fromSlot.setStatus(SlotStatus.FREE);
            locationSlotRepository.save(fromSlot);
        }

        GateOutResponse response = new GateOutResponse();
        response.setMovementId(movement.getId());
        response.setContainerId(container.getId());
        response.setContainerNumber(container.getContainerNumber());
        response.setContainerStatus(container.getStatus());
        response.setGatedOutAt(container.getGatedOutAt());
        return response;
    }

    @Transactional
    public ContainerEntity updateContainer(String containerNumber, UpdateContainerRequest request) {
        ContainerEntity container = containerRepository.findByContainerNumber(containerNumber.trim())
                .orElseThrow(() -> new InvalidOperationException("Container not found: " + containerNumber));
        if (request.getType() != null && !request.getType().isBlank()) {
            container.setType(request.getType());
        }
        if (request.getSize() != null && !request.getSize().isBlank()) {
            container.setSize(request.getSize());
        }
        if (request.getOwner() != null) {
            container.setOwner(request.getOwner().isBlank() ? null : request.getOwner().trim());
        }
        if (request.getWeightKg() != null) {
            container.setWeightKg(request.getWeightKg());
        }
        if (request.getClientId() != null) {
            if (request.getClientId() == 0) {
                container.setClient(null);
            } else {
                ClientEntity client = clientRepository.findById(request.getClientId())
                        .orElseThrow(() -> new InvalidOperationException("Client not found: " + request.getClientId()));
                container.setClient(client);
            }
        }
        return containerRepository.save(container);
    }

    @Transactional
    public void deleteContainer(String containerNumber) {
        ContainerEntity container = containerRepository.findByContainerNumber(containerNumber.trim())
                .orElseThrow(() -> new InvalidOperationException("Container not found: " + containerNumber));
        Long containerId = container.getId();
        assignmentRepository.findByContainerId(containerId).forEach(assignmentRepository::delete);
        movementRepository.findByContainerIdOrderByCompletedAtAsc(containerId).forEach(movementRepository::delete);
        LocationSlotEntity slot = container.getCurrentLocationSlot();
        if (slot != null) {
            slot.setStatus(SlotStatus.FREE);
            locationSlotRepository.save(slot);
        }
        containerRepository.delete(container);
    }

    private ContainerEntity resolveContainer(Long containerId, String containerNumber) {
        if (containerId != null) {
            return containerRepository.findById(containerId)
                    .orElseThrow(() -> new InvalidOperationException("Container not found: " + containerId));
        }
        if (containerNumber != null && !containerNumber.isBlank()) {
            return containerRepository.findByContainerNumber(containerNumber)
                    .orElseThrow(() -> new InvalidOperationException("Container not found: " + containerNumber));
        }
        throw new InvalidOperationException("Provide containerId or containerNumber");
    }

    private void transitionTo(ContainerEntity container, ContainerStatus target, String action) {
        ContainerStatus current = container.getStatus();
        if (current == target) {
            return;
        }
        boolean allowed = switch (target) {
            case RECEIVED -> current == null || current == ContainerStatus.GATED_OUT;
            case IN_YARD -> current == ContainerStatus.RECEIVED || current == ContainerStatus.DISCHARGED || current == ContainerStatus.IN_YARD;
            case ASSIGNED -> current == ContainerStatus.RECEIVED || current == ContainerStatus.IN_YARD || current == ContainerStatus.LOADED;
            case LOADED -> current == ContainerStatus.ASSIGNED;
            case DISCHARGED -> current == ContainerStatus.ASSIGNED || current == ContainerStatus.LOADED;
            case GATED_OUT -> current == ContainerStatus.RECEIVED || current == ContainerStatus.IN_YARD || current == ContainerStatus.DISCHARGED;
        };
        if (!allowed) {
            throw new InvalidOperationException("Invalid container transition " + current + " -> " + target + " during " + action);
        }
        container.setStatus(target);
    }

    private void assertSlotIsFreeAndUnoccupied(LocationSlotEntity slot) {
        if (slot.getStatus() != SlotStatus.FREE) {
            throw new InvalidOperationException("Slot " + slot.getSlotCode() + " is not FREE");
        }
        List<ContainerEntity> occupying = containerRepository.findByCurrentLocationSlotId(slot.getId());
        if (!occupying.isEmpty()) {
            throw new InvalidOperationException("Slot " + slot.getSlotCode() + " has occupancy mismatch");
        }
    }

    private void assertContainerOccupiesSlot(ContainerEntity container, LocationSlotEntity slot) {
        if (container.getCurrentLocationSlot() == null || !container.getCurrentLocationSlot().getId().equals(slot.getId())) {
            throw new InvalidOperationException("Container is not in the specified slot");
        }
        List<ContainerEntity> occupying = containerRepository.findByCurrentLocationSlotId(slot.getId());
        if (occupying.size() != 1 || !occupying.get(0).getId().equals(container.getId())) {
            throw new InvalidOperationException("Slot " + slot.getSlotCode() + " occupancy is inconsistent with container identity");
        }
    }
}
