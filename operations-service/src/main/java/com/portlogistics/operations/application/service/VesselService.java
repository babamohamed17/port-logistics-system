package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.VesselDetailDto;
import com.portlogistics.operations.application.dto.VesselListItemDto;
import com.portlogistics.operations.application.dto.VesselRequest;
import com.portlogistics.operations.domain.InvalidOperationException;
import com.portlogistics.operations.domain.VesselStatus;
import com.portlogistics.operations.infrastructure.persistence.AssignmentRepository;
import com.portlogistics.operations.infrastructure.persistence.MovementRepository;
import com.portlogistics.operations.infrastructure.persistence.VesselEntity;
import com.portlogistics.operations.infrastructure.persistence.VesselRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * CRUD for vessels (operations-service). Used for vessel calls at the terminal.
 */
@Service
public class VesselService {

    private final VesselRepository vesselRepository;
    private final AssignmentRepository assignmentRepository;
    private final MovementRepository movementRepository;
    private final NotificationService notificationService;

    public VesselService(VesselRepository vesselRepository,
                         AssignmentRepository assignmentRepository,
                         MovementRepository movementRepository,
                         NotificationService notificationService) {
        this.vesselRepository = vesselRepository;
        this.assignmentRepository = assignmentRepository;
        this.movementRepository = movementRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public VesselDetailDto getById(Long id) {
        VesselEntity entity = vesselRepository.findById(id)
                .orElseThrow(() -> new InvalidOperationException("Vessel not found: " + id));
        return toDetailDto(entity);
    }

    @Transactional
    public VesselListItemDto create(VesselRequest request) {
        VesselEntity entity = new VesselEntity();
        mapRequestToEntity(request, entity);
        entity.setStatus(VesselStatus.EXPECTED);
        entity = vesselRepository.save(entity);
        return toListItem(entity);
    }

    @Transactional
    public VesselListItemDto update(Long id, VesselRequest request) {
        VesselEntity entity = vesselRepository.findById(id)
                .orElseThrow(() -> new InvalidOperationException("Vessel not found: " + id));
        String before = snapshot(entity);
        mapRequestToEntity(request, entity);
        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            try {
                entity.setStatus(VesselStatus.valueOf(request.getStatus().trim().toUpperCase()));
            } catch (IllegalArgumentException ignored) { }
        }
        entity = vesselRepository.save(entity);
        String after = snapshot(entity);
        if (!before.equals(after)) {
            notificationService.notifyVesselChange(entity.getId(), entity.getVesselName());
        }
        return toListItem(entity);
    }

    private static String snapshot(VesselEntity v) {
        return (v.getVesselName() != null ? v.getVesselName() : "") + "|" +
                (v.getVoyageNumber() != null ? v.getVoyageNumber() : "") + "|" +
                (v.getBerthId() != null ? v.getBerthId() : "") + "|" +
                (v.getEta() != null ? v.getEta().toString() : "") + "|" +
                (v.getEtd() != null ? v.getEtd().toString() : "") + "|" +
                (v.getStatus() != null ? v.getStatus().name() : "");
    }

    @Transactional
    public void delete(Long id) {
        VesselEntity entity = vesselRepository.findById(id)
                .orElseThrow(() -> new InvalidOperationException("Vessel not found: " + id));
        if (!assignmentRepository.findByVesselId(id).isEmpty()) {
            throw new InvalidOperationException("Cannot delete vessel: it has assignments. Remove or reassign them first.");
        }
        if (!movementRepository.findByVesselId(id).isEmpty()) {
            throw new InvalidOperationException("Cannot delete vessel: it has movements. Deletion is not allowed for traceability.");
        }
        vesselRepository.delete(entity);
    }

    private void mapRequestToEntity(VesselRequest request, VesselEntity entity) {
        entity.setVesselName(request.getVesselName().trim());
        entity.setImoNumber(request.getImoNumber().trim());
        entity.setVoyageNumber(request.getVoyageNumber().trim());
        entity.setBerthId(request.getBerthId() != null && !request.getBerthId().isBlank() ? request.getBerthId().trim() : null);
        entity.setEta(request.getEta());
        entity.setAta(request.getAta());
        entity.setEtd(request.getEtd());
        entity.setAtd(request.getAtd());
    }

    private static VesselListItemDto toListItem(VesselEntity v) {
        VesselListItemDto dto = new VesselListItemDto();
        dto.setId(v.getId());
        dto.setVesselName(v.getVesselName());
        dto.setImoNumber(v.getImoNumber());
        dto.setVoyageNumber(v.getVoyageNumber());
        dto.setStatus(v.getStatus() != null ? v.getStatus().name() : null);
        return dto;
    }

    private static VesselDetailDto toDetailDto(VesselEntity v) {
        VesselDetailDto dto = new VesselDetailDto();
        dto.setId(v.getId());
        dto.setVesselName(v.getVesselName());
        dto.setImoNumber(v.getImoNumber());
        dto.setVoyageNumber(v.getVoyageNumber());
        dto.setStatus(v.getStatus() != null ? v.getStatus().name() : null);
        dto.setBerthId(v.getBerthId());
        dto.setEta(v.getEta());
        dto.setAta(v.getAta());
        dto.setEtd(v.getEtd());
        dto.setAtd(v.getAtd());
        dto.setLastEtaPredictedHours(v.getLastEtaPredictedHours());
        dto.setLastEtaConfidenceScore(v.getLastEtaConfidenceScore());
        dto.setLastEtaPredictedAt(v.getLastEtaPredictedAt());
        dto.setLastEtaSource(v.getLastEtaSource());
        return dto;
    }
}
