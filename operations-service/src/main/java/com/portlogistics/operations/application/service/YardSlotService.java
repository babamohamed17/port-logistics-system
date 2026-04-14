package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.CreateSlotRequest;
import com.portlogistics.operations.application.dto.UpdateSlotStatusRequest;
import com.portlogistics.operations.application.dto.YardSlotResponse;
import com.portlogistics.operations.domain.SlotStatus;
import com.portlogistics.operations.infrastructure.persistence.ContainerEntity;
import com.portlogistics.operations.infrastructure.persistence.LocationSlotEntity;
import com.portlogistics.operations.infrastructure.persistence.LocationSlotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class YardSlotService {

    private final LocationSlotRepository locationSlotRepository;
    private final NotificationService notificationService;

    public YardSlotService(LocationSlotRepository locationSlotRepository, NotificationService notificationService) {
        this.locationSlotRepository = locationSlotRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<YardSlotResponse> getAllSlots() {
        return getAllSlots(null);
    }

    @Transactional(readOnly = true)
    public List<YardSlotResponse> getAllSlots(Long clientScopeId) {
        List<LocationSlotEntity> slots = clientScopeId != null
                ? locationSlotRepository.findAllWithContainerByClientId(clientScopeId)
                : locationSlotRepository.findAllWithContainer();
        return slots.stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public YardSlotResponse createSlot(CreateSlotRequest request) {
        if (locationSlotRepository.findBySlotCode(request.getSlotCode().trim()).isPresent()) {
            throw new IllegalArgumentException("Slot code already exists: " + request.getSlotCode());
        }
        SlotStatus status = parseEditableStatus(request.getStatus());
        LocationSlotEntity e = new LocationSlotEntity();
        e.setSlotCode(request.getSlotCode().trim());
        e.setZone(request.getZone().trim());
        e.setStack(request.getStack().trim());
        e.setTier(request.getTier());
        e.setRow(request.getRow().trim());
        e.setStatus(status);
        e = locationSlotRepository.save(e);
        return toResponse(e);
    }

    @Transactional
    public void deleteSlot(Long id) {
        LocationSlotEntity slot = locationSlotRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Slot not found: " + id));
        if (slot.getStatus() == SlotStatus.OCCUPIED) {
            throw new IllegalArgumentException("Cannot delete slot that is occupied. Move or gate-out the container first.");
        }
        locationSlotRepository.delete(slot);
    }

    @Transactional
    public YardSlotResponse updateSlotStatus(Long id, UpdateSlotStatusRequest request) {
        LocationSlotEntity slot = locationSlotRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Slot not found: " + id));
        SlotStatus newStatus = parseEditableStatus(request.getStatus());
        if (slot.getStatus() == SlotStatus.OCCUPIED && newStatus == SlotStatus.FREE) {
            throw new IllegalArgumentException("Cannot set slot to Free while occupied. Move or gate-out the container first.");
        }
        slot.setStatus(newStatus);
        slot = locationSlotRepository.save(slot);
        if (newStatus == SlotStatus.BLOCKED || newStatus == SlotStatus.MAINTENANCE) {
            ContainerEntity c = slot.getCurrentContainer();
            notificationService.notifySlotBlocked(
                    slot.getSlotCode(),
                    newStatus.name(),
                    c != null ? c.getContainerNumber() : null,
                    c != null && c.getClient() != null ? c.getClient().getId() : null
            );
        }
        return toResponse(slot);
    }

    private static SlotStatus parseEditableStatus(String value) {
        if (value == null || value.isBlank()) return SlotStatus.FREE;
        try {
            SlotStatus s = SlotStatus.valueOf(value.trim().toUpperCase());
            if (s == SlotStatus.OCCUPIED) return SlotStatus.FREE;
            return s;
        } catch (IllegalArgumentException e) {
            return SlotStatus.FREE;
        }
    }

    private YardSlotResponse toResponse(LocationSlotEntity s) {
        YardSlotResponse r = new YardSlotResponse();
        r.setId(s.getId());
        r.setSlotCode(s.getSlotCode());
        r.setZone(s.getZone());
        r.setStack(s.getStack());
        r.setTier(s.getTier());
        r.setRow(s.getRow());
        r.setStatus(s.getStatus() != null ? s.getStatus().name() : null);
        ContainerEntity c = s.getCurrentContainer();
        if (c != null) {
            r.setContainerId(c.getId());
            r.setContainerNumber(c.getContainerNumber());
            r.setContainerSize(c.getSize());
            r.setContainerType(c.getType());
            r.setContainerStatus(c.getStatus() != null ? c.getStatus().name() : null);
        }
        return r;
    }
}
