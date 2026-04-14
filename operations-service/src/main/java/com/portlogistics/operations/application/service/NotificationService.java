package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.GovernancePolicyDto;
import com.portlogistics.operations.application.dto.NotificationDto;
import com.portlogistics.operations.domain.InvalidOperationException;
import com.portlogistics.operations.infrastructure.persistence.ContainerEntity;
import com.portlogistics.operations.infrastructure.persistence.ContainerRepository;
import com.portlogistics.operations.infrastructure.persistence.NotificationEntity;
import com.portlogistics.operations.infrastructure.persistence.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class NotificationService {
    private final NotificationRepository notificationRepository;
    private final ContainerRepository containerRepository;
    private final GovernancePolicyService governancePolicyService;

    public NotificationService(
            NotificationRepository notificationRepository,
            ContainerRepository containerRepository,
            GovernancePolicyService governancePolicyService
    ) {
        this.notificationRepository = notificationRepository;
        this.containerRepository = containerRepository;
        this.governancePolicyService = governancePolicyService;
    }

    @Transactional
    public List<NotificationDto> listForUser(String role, Long clientId) {
        ensureContainerDelayedNotifications();
        String normalizedRole = role == null ? "" : role.trim().toUpperCase();
        return notificationRepository.findForUser(normalizedRole, clientId).stream().map(this::toDto).toList();
    }

    @Transactional
    public NotificationDto markAsRead(Long id, String role, Long clientId) {
        NotificationEntity entity = notificationRepository.findById(id)
                .orElseThrow(() -> new InvalidOperationException("Notification not found"));
        if (!canAccess(entity, role, clientId)) {
            throw new InvalidOperationException("Notification not found");
        }
        if (!entity.isRead()) {
            entity.setRead(true);
            entity.setReadAt(Instant.now());
            entity = notificationRepository.save(entity);
        }
        return toDto(entity);
    }

    @Transactional
    public int markAllAsRead(String role, Long clientId) {
        List<NotificationEntity> list = notificationRepository.findForUser(role != null ? role.trim().toUpperCase() : "", clientId);
        int changed = 0;
        for (NotificationEntity n : list) {
            if (!n.isRead()) {
                n.setRead(true);
                n.setReadAt(Instant.now());
                notificationRepository.save(n);
                changed++;
            }
        }
        return changed;
    }

    @Transactional
    public void notifySlotBlocked(String slotCode, String status, String containerNumber, Long clientId) {
        String msg = "Slot " + slotCode + " is now " + status + ".";
        createRoleNotification("SLOT_BLOCKED", "Slot blocked/maintenance", msg, "AGENT", null, containerNumber, null, null, slotCode);
        createRoleNotification("SLOT_BLOCKED", "Slot blocked/maintenance", msg, "ADMIN", null, containerNumber, null, null, slotCode);
        if (clientId != null) {
            createClientNotification("SLOT_BLOCKED", "Slot blocked/maintenance", msg, clientId, containerNumber, null, null, slotCode);
        }
    }

    @Transactional
    public void notifyVesselChange(Long vesselId, String vesselName) {
        String msg = "Vessel plan updated for " + vesselName + ".";
        createRoleNotification("VESSEL_CHANGE", "Vessel change", msg, "ALL", null, null, null, vesselId, null);
    }

    @Transactional
    public void notifyRequestDecision(Long clientId, Long requestId, String status, String containerNumber) {
        String msg = "Your request #" + requestId + " was " + status + ".";
        createClientNotification("REQUEST_" + status, "Request " + status.toLowerCase(), msg, clientId, containerNumber, requestId, null, null);
    }

    private void ensureContainerDelayedNotifications() {
        GovernancePolicyDto policy = governancePolicyService.getPolicy();
        int thresholdHours = policy.getMaxDwellThresholdHours() != null ? policy.getMaxDwellThresholdHours() : 168;
        Instant limit = Instant.now().minus(thresholdHours, ChronoUnit.HOURS);
        List<ContainerEntity> delayed = containerRepository.findAll().stream()
                .filter(c -> c.getReceivedAt() != null)
                .filter(c -> c.getGatedOutAt() == null)
                .filter(c -> c.getReceivedAt().isBefore(limit))
                .toList();
        for (ContainerEntity c : delayed) {
            String number = c.getContainerNumber();
            String message = "Container " + number + " exceeded dwell threshold (" + thresholdHours + "h).";
            if (notificationRepository.findFirstByTypeAndContainerNumberAndTargetRoleAndIsReadFalse("CONTAINER_DELAYED", number, "AGENT").isEmpty()) {
                createRoleNotification("CONTAINER_DELAYED", "Container delayed", message, "AGENT", null, number, null, null, null);
            }
            if (notificationRepository.findFirstByTypeAndContainerNumberAndTargetRoleAndIsReadFalse("CONTAINER_DELAYED", number, "ADMIN").isEmpty()) {
                createRoleNotification("CONTAINER_DELAYED", "Container delayed", message, "ADMIN", null, number, null, null, null);
            }
            Long clientId = c.getClient() != null ? c.getClient().getId() : null;
            if (clientId != null && notificationRepository.findFirstByTypeAndContainerNumberAndTargetClientIdAndIsReadFalse("CONTAINER_DELAYED", number, clientId).isEmpty()) {
                createClientNotification("CONTAINER_DELAYED", "Container delayed", message, clientId, number, null, null, null);
            }
        }
    }

    private void createRoleNotification(String type, String title, String message, String role, Long targetClientId, String containerNumber, Long requestId, Long vesselId, String slotCode) {
        NotificationEntity n = new NotificationEntity();
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        n.setTargetRole(role);
        n.setTargetClientId(targetClientId);
        n.setContainerNumber(containerNumber);
        n.setRequestId(requestId);
        n.setVesselId(vesselId);
        n.setSlotCode(slotCode);
        n.setEventAt(Instant.now());
        notificationRepository.save(n);
    }

    private void createClientNotification(String type, String title, String message, Long clientId, String containerNumber, Long requestId, Long vesselId, String slotCode) {
        NotificationEntity n = new NotificationEntity();
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        n.setTargetRole("CLIENT");
        n.setTargetClientId(clientId);
        n.setContainerNumber(containerNumber);
        n.setRequestId(requestId);
        n.setVesselId(vesselId);
        n.setSlotCode(slotCode);
        n.setEventAt(Instant.now());
        notificationRepository.save(n);
    }

    private boolean canAccess(NotificationEntity n, String role, Long clientId) {
        String normalizedRole = role == null ? "" : role.trim().toUpperCase();
        if (n.getTargetClientId() != null) {
            return clientId != null && n.getTargetClientId().equals(clientId);
        }
        if ("ALL".equalsIgnoreCase(n.getTargetRole())) return true;
        return n.getTargetRole() != null && n.getTargetRole().equalsIgnoreCase(normalizedRole);
    }

    private NotificationDto toDto(NotificationEntity n) {
        NotificationDto dto = new NotificationDto();
        dto.setId(n.getId());
        dto.setType(n.getType());
        dto.setTitle(n.getTitle());
        dto.setMessage(n.getMessage());
        dto.setRead(n.isRead());
        dto.setEventAt(n.getEventAt());
        dto.setReadAt(n.getReadAt());
        dto.setCreatedAt(n.getCreatedAt());
        return dto;
    }
}
