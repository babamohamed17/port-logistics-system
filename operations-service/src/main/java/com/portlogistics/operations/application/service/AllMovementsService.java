package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.MovementListItemDto;
import com.portlogistics.operations.domain.MovementType;
import com.portlogistics.operations.infrastructure.persistence.MovementEntity;
import com.portlogistics.operations.infrastructure.persistence.MovementRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Terminal-wide list of movements with optional filters (date range, type).
 * Uses list + count queries with JOIN FETCH to avoid LazyInitializationException with pagination.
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
    public Page<MovementListItemDto> findAll(Instant from, Instant to, MovementType type, int page, int size, Long clientScopeId) {
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(Math.max(0, page), safeSize);

        List<Long> ids;
        long total;
        if (type != null && from != null && to != null) {
            if (clientScopeId != null) {
                ids = movementRepository.findIdsByClientIdAndMovementTypeAndCompletedAtBetweenOrderByCompletedAtDesc(clientScopeId, type, from, to, pageable);
                total = movementRepository.countByClientIdAndMovementTypeAndCompletedAtBetween(clientScopeId, type, from, to);
            } else {
                ids = movementRepository.findIdsByMovementTypeAndCompletedAtBetweenOrderByCompletedAtDesc(type, from, to, pageable);
                total = movementRepository.countByMovementTypeAndCompletedAtBetween(type, from, to);
            }
        } else if (type != null) {
            if (clientScopeId != null) {
                ids = movementRepository.findIdsByClientIdAndMovementTypeOrderByCompletedAtDesc(clientScopeId, type, pageable);
                total = movementRepository.countByClientIdAndMovementType(clientScopeId, type);
            } else {
                ids = movementRepository.findIdsByMovementTypeOrderByCompletedAtDesc(type, pageable);
                total = movementRepository.countByMovementType(type);
            }
        } else if (from != null && to != null) {
            if (clientScopeId != null) {
                ids = movementRepository.findIdsByClientIdAndCompletedAtBetweenOrderByCompletedAtDesc(clientScopeId, from, to, pageable);
                total = movementRepository.countByClientIdAndCompletedAtBetween(clientScopeId, from, to);
            } else {
                ids = movementRepository.findIdsByCompletedAtBetweenOrderByCompletedAtDesc(from, to, pageable);
                total = movementRepository.countByCompletedAtBetween(from, to);
            }
        } else {
            if (clientScopeId != null) {
                ids = movementRepository.findIdsAllByClientIdOrderByCompletedAtDesc(clientScopeId, pageable);
                total = movementRepository.countAllByClientId(clientScopeId);
            } else {
                ids = movementRepository.findIdsAllByOrderByCompletedAtDesc(pageable);
                total = movementRepository.countAll();
            }
        }

        List<MovementEntity> entities = ids.isEmpty()
                ? new ArrayList<>()
                : movementRepository.findAllByIdInOrderByCompletedAtDesc(ids);
        entities.sort(Comparator.comparingInt(e -> ids.indexOf(e.getId())));
        List<MovementListItemDto> content = entities.stream().map(this::toDto).collect(Collectors.toList());
        return new PageImpl<>(content, pageable, total);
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
