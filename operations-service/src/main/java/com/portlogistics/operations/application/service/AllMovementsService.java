package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.MovementListItemDto;
import com.portlogistics.operations.domain.MovementType;
import com.portlogistics.operations.infrastructure.persistence.MovementEntity;
import com.portlogistics.operations.infrastructure.persistence.MovementRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

/**
 * Terminal-wide list of movements with optional filters (date range, type).
 */
@Service
public class AllMovementsService {

    private static final int DEFAULT_PAGE_SIZE = 50;
    private static final int MAX_PAGE_SIZE = 200;

    private final MovementRepository movementRepository;

    public AllMovementsService(MovementRepository movementRepository) {
        this.movementRepository = movementRepository;
    }

    @Transactional(readOnly = true)
    public Page<MovementListItemDto> findAll(Instant from, Instant to, MovementType type, int page, int size) {
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(Math.max(0, page), safeSize);

        Page<MovementEntity> entities;
        if (type != null && from != null && to != null) {
            entities = movementRepository.findByMovementTypeAndCompletedAtBetweenOrderByCompletedAtDesc(
                    type, from, to, pageable);
        } else if (type != null) {
            entities = movementRepository.findByMovementTypeOrderByCompletedAtDesc(type, pageable);
        } else if (from != null && to != null) {
            entities = movementRepository.findByCompletedAtBetweenOrderByCompletedAtDesc(from, to, pageable);
        } else {
            entities = movementRepository.findAllByOrderByCompletedAtDesc(pageable);
        }

        return entities.map(this::toDto);
    }

    private MovementListItemDto toDto(MovementEntity m) {
        MovementListItemDto dto = new MovementListItemDto();
        dto.setId(m.getId());
        dto.setContainerNumber(m.getContainer() != null ? m.getContainer().getContainerNumber() : null);
        dto.setMovementType(m.getMovementType() != null ? m.getMovementType().name() : null);
        dto.setStatus(m.getStatus() != null ? m.getStatus().name() : null);
        dto.setFromSlotCode(m.getFromSlot() != null ? m.getFromSlot().getSlotCode() : null);
        dto.setToSlotCode(m.getToSlot() != null ? m.getToSlot().getSlotCode() : null);
        dto.setVesselName(m.getVessel() != null ? m.getVessel().getVesselName() : null);
        dto.setCompletedAt(m.getCompletedAt());
        return dto;
    }
}
