package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.ContainerTrackingResponse;
import com.portlogistics.operations.domain.InvalidOperationException;
import com.portlogistics.operations.infrastructure.persistence.ContainerRepository;
import com.portlogistics.operations.infrastructure.persistence.MovementRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.stream.Collectors;

/**
 * Read-only container tracking for dashboard (search by container number, recent movements).
 */
@Service
public class ContainerTrackingService {

    private static final int MAX_MOVEMENTS = 50;

    private final ContainerRepository containerRepository;
    private final MovementRepository movementRepository;

    public ContainerTrackingService(ContainerRepository containerRepository,
                                    MovementRepository movementRepository) {
        this.containerRepository = containerRepository;
        this.movementRepository = movementRepository;
    }

    @Transactional(readOnly = true)
    public ContainerTrackingResponse searchByContainerNumber(String containerNumber, Long clientScopeId) {
        if (containerNumber == null || containerNumber.isBlank()) {
            throw new InvalidOperationException("containerNumber is required");
        }
        var containerOpt = clientScopeId != null
                ? containerRepository.findByContainerNumberAndClientId(containerNumber.trim(), clientScopeId)
                : containerRepository.findByContainerNumber(containerNumber.trim());
        var container = containerOpt
                .orElseThrow(() -> new InvalidOperationException("Container not found: " + containerNumber));

        var movements = movementRepository.findByContainerIdOrderByCompletedAtDesc(
                container.getId(), PageRequest.of(0, MAX_MOVEMENTS));

        ContainerTrackingResponse response = new ContainerTrackingResponse();
        response.setContainerId(container.getId());
        response.setContainerNumber(container.getContainerNumber());
        response.setSize(container.getSize());
        response.setType(container.getType());
        response.setStatus(container.getStatus());
        response.setOwner(container.getOwner());
        if (container.getClient() != null) {
            response.setClientId(container.getClient().getId());
            response.setClientName(container.getClient().getName());
        }
        response.setReceivedAt(container.getReceivedAt());
        response.setGatedOutAt(container.getGatedOutAt());
        response.setLastEtaPredictedHours(container.getLastEtaPredictedHours());
        response.setLastEtaConfidenceScore(container.getLastEtaConfidenceScore());
        response.setLastEtaPredictedAt(container.getLastEtaPredictedAt());
        response.setLastEtaSource(container.getLastEtaSource());
        if (container.getCurrentLocationSlot() != null) {
            response.setCurrentSlotCode(container.getCurrentLocationSlot().getSlotCode());
        }

        response.setMovements(movements.stream().map(m -> {
            var item = new ContainerTrackingResponse.MovementItem();
            item.setId(m.getId());
            item.setMovementType(m.getMovementType().name());
            item.setStatus(m.getStatus().name());
            item.setCompletedAt(m.getCompletedAt());
            if (m.getFromSlot() != null) item.setFromSlotCode(m.getFromSlot().getSlotCode());
            if (m.getToSlot() != null) item.setToSlotCode(m.getToSlot().getSlotCode());
            if (m.getVessel() != null) item.setVesselName(m.getVessel().getVesselName());
            return item;
        }).collect(Collectors.toList()));

        return response;
    }
}
