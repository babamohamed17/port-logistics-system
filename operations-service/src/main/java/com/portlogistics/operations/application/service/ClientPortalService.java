package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.*;
import com.portlogistics.operations.domain.ClientRequestType;
import com.portlogistics.operations.domain.ClientRequestStatus;
import com.portlogistics.operations.domain.ContainerStatus;
import com.portlogistics.operations.domain.InvalidOperationException;
import com.portlogistics.operations.infrastructure.persistence.ClientEntity;
import com.portlogistics.operations.infrastructure.persistence.ClientRepository;
import com.portlogistics.operations.infrastructure.persistence.ClientRequestEntity;
import com.portlogistics.operations.infrastructure.persistence.ClientRequestRepository;
import com.portlogistics.operations.infrastructure.persistence.ClientRequestStatusLogEntity;
import com.portlogistics.operations.infrastructure.persistence.ClientRequestStatusLogRepository;
import com.portlogistics.operations.infrastructure.persistence.ContainerEntity;
import com.portlogistics.operations.infrastructure.persistence.ContainerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
public class ClientPortalService {

    private final ClientRepository clientRepository;
    private final ContainerRepository containerRepository;
    private final ClientRequestRepository clientRequestRepository;
    private final ClientRequestStatusLogRepository clientRequestStatusLogRepository;
    private final GovernancePolicyService governancePolicyService;
    private final NotificationService notificationService;

    public ClientPortalService(ClientRepository clientRepository,
                               ContainerRepository containerRepository,
                               ClientRequestRepository clientRequestRepository,
                               ClientRequestStatusLogRepository clientRequestStatusLogRepository,
                               GovernancePolicyService governancePolicyService,
                               NotificationService notificationService) {
        this.clientRepository = clientRepository;
        this.containerRepository = containerRepository;
        this.clientRequestRepository = clientRequestRepository;
        this.clientRequestStatusLogRepository = clientRequestStatusLogRepository;
        this.governancePolicyService = governancePolicyService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<ClientAlertDto> getAlerts(Long clientId) {
        GovernancePolicyDto policy = governancePolicyService.getPolicy();
        int maxDwellHours = policy.getMaxDwellThresholdHours() != null ? policy.getMaxDwellThresholdHours() : 168;
        int alertThresholdPercent = policy.getAlertThresholdPercent() != null ? policy.getAlertThresholdPercent() : 85;
        int blockedMaintenanceLimit = policy.getBlockedMaintenanceLimit() != null ? policy.getBlockedMaintenanceLimit() : 15;

        var containers = containerRepository.findByClientId(clientId);
        long delayed = containers.stream()
                .filter(c -> c.getReceivedAt() != null && c.getGatedOutAt() == null)
                .filter(c -> c.getReceivedAt().isBefore(Instant.now().minus(maxDwellHours, ChronoUnit.HOURS)))
                .count();
        long blocked = containers.stream()
                .filter(c -> c.getCurrentLocationSlot() != null && c.getCurrentLocationSlot().getStatus() != null)
                .filter(c -> {
                    var status = c.getCurrentLocationSlot().getStatus().name();
                    return "BLOCKED".equals(status) || "MAINTENANCE".equals(status);
                })
                .count();

        List<ClientAlertDto> list = new ArrayList<>();
        if (delayed > 0) {
            ClientAlertDto a = new ClientAlertDto();
            a.setCode("CONTAINER_DELAYED");
            a.setSeverity("HIGH");
            a.setMessage("Containers with dwell time above " + maxDwellHours + " hours");
            a.setCount(delayed);
            a.setUpdatedAt(Instant.now());
            list.add(a);
        }
        if (blocked > 0) {
            ClientAlertDto a = new ClientAlertDto();
            a.setCode("SLOT_BLOCKED");
            a.setSeverity("MEDIUM");
            a.setMessage("Containers currently in blocked or maintenance slots");
            a.setCount(blocked);
            a.setUpdatedAt(Instant.now());
            list.add(a);
        }
        if (blocked > blockedMaintenanceLimit) {
            ClientAlertDto a = new ClientAlertDto();
            a.setCode("BLOCKED_LIMIT_EXCEEDED");
            a.setSeverity("HIGH");
            a.setMessage("Blocked/maintenance slots exceed configured policy limit");
            a.setCount(blocked);
            a.setUpdatedAt(Instant.now());
            list.add(a);
        }
        long inYard = containers.stream()
                .filter(c -> c.getStatus() == ContainerStatus.IN_YARD)
                .count();
        if (!containers.isEmpty()) {
            double pct = (100.0 * inYard) / containers.size();
            if (pct >= alertThresholdPercent) {
                ClientAlertDto a = new ClientAlertDto();
                a.setCode("CLIENT_YARD_OCCUPANCY_HIGH");
                a.setSeverity("MEDIUM");
                a.setMessage("Your in-yard occupancy is above threshold (" + alertThresholdPercent + "%)");
                a.setCount(Math.round((float) pct));
                a.setUpdatedAt(Instant.now());
                list.add(a);
            }
        }
        return list;
    }

    @Transactional
    public ClientRequestDto createRequest(Long clientId, String username, CreateClientRequestDto request) {
        ClientEntity client = clientRepository.findById(clientId)
                .orElseThrow(() -> new InvalidOperationException("Client profile not found"));

        ContainerEntity container = null;
        if (request.getContainerNumber() != null && !request.getContainerNumber().isBlank()) {
            container = containerRepository.findByContainerNumberAndClientId(request.getContainerNumber().trim(), clientId)
                    .orElseThrow(() -> new InvalidOperationException("Container not found for this client"));
        }
        validateRequestRules(request, container);

        ClientRequestEntity entity = new ClientRequestEntity();
        entity.setClient(client);
        entity.setContainer(container);
        entity.setRequestType(request.getRequestType());
        entity.setStatus(ClientRequestStatus.PENDING);
        entity.setReason(request.getReason());
        entity.setCreatedBy(username);

        ClientRequestEntity saved = clientRequestRepository.save(entity);
        appendLog(saved, null, ClientRequestStatus.PENDING, username, "Request created by client");
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public List<ClientRequestDto> listRequests(Long clientId) {
        return clientRequestRepository.findByClientIdOrderByCreatedAtDesc(clientId).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ClientRequestDto> listAllRequests() {
        return clientRequestRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public ClientRequestDto getRequest(Long clientId, Long requestId) {
        ClientRequestEntity request = clientRequestRepository.findById(requestId)
                .orElseThrow(() -> new InvalidOperationException("Request not found"));
        if (request.getClient() == null || request.getClient().getId() == null || !request.getClient().getId().equals(clientId)) {
            throw new InvalidOperationException("Request not found for this client");
        }
        return toDto(request);
    }

    @Transactional
    public ClientRequestDto cancelRequest(Long clientId, Long requestId, String username) {
        ClientRequestEntity request = clientRequestRepository.findById(requestId)
                .orElseThrow(() -> new InvalidOperationException("Request not found"));
        if (request.getClient() == null || request.getClient().getId() == null || !request.getClient().getId().equals(clientId)) {
            throw new InvalidOperationException("Request not found for this client");
        }
        if (request.getStatus() != ClientRequestStatus.PENDING) {
            throw new InvalidOperationException("Only PENDING requests can be cancelled");
        }
        ClientRequestStatus from = request.getStatus();
        request.setStatus(ClientRequestStatus.REJECTED);
        request.setReason(request.getReason() == null || request.getReason().isBlank()
                ? "Cancelled by client"
                : request.getReason());
        ClientRequestEntity saved = clientRequestRepository.save(request);
        appendLog(saved, from, ClientRequestStatus.REJECTED, username, "Request cancelled by client");
        return toDto(saved);
    }

    @Transactional
    public ClientRequestDto updateRequestStatus(Long requestId, UpdateClientRequestStatusDto body, String username) {
        ClientRequestEntity request = clientRequestRepository.findById(requestId)
                .orElseThrow(() -> new InvalidOperationException("Request not found"));
        ClientRequestStatus from = request.getStatus();
        ClientRequestStatus to = body.getStatus();
        if (from == to) {
            return toDto(request);
        }
        if (!isTransitionAllowed(from, to)) {
            throw new InvalidOperationException("Invalid status transition: " + from + " -> " + to);
        }
        request.setStatus(to);
        ClientRequestEntity saved = clientRequestRepository.save(request);
        appendLog(saved, from, to, username, body.getNote() != null ? body.getNote() : "Status updated by agent/admin");
        if (to == ClientRequestStatus.APPROVED || to == ClientRequestStatus.REJECTED) {
            Long clientId = saved.getClient() != null ? saved.getClient().getId() : null;
            if (clientId != null) {
                String containerNumber = saved.getContainer() != null ? saved.getContainer().getContainerNumber() : null;
                notificationService.notifyRequestDecision(clientId, saved.getId(), to.name(), containerNumber);
            }
        }
        return toDto(saved);
    }

    private void validateRequestRules(CreateClientRequestDto request, ContainerEntity container) {
        if (request.getRequestType() == ClientRequestType.GATE_OUT) {
            if (container == null) {
                throw new InvalidOperationException("GATE_OUT request requires a container number");
            }
            if (container.getStatus() == ContainerStatus.GATED_OUT || container.getStatus() == ContainerStatus.LOADED) {
                throw new InvalidOperationException("Container status does not allow gate-out request");
            }
        }
        if (request.getRequestType() == ClientRequestType.PICKUP && container != null && container.getStatus() == ContainerStatus.GATED_OUT) {
            throw new InvalidOperationException("Container already gated out");
        }
    }

    private boolean isTransitionAllowed(ClientRequestStatus from, ClientRequestStatus to) {
        if (from == ClientRequestStatus.PENDING) {
            return to == ClientRequestStatus.IN_PROGRESS || to == ClientRequestStatus.APPROVED || to == ClientRequestStatus.REJECTED;
        }
        if (from == ClientRequestStatus.IN_PROGRESS) {
            return to == ClientRequestStatus.APPROVED || to == ClientRequestStatus.REJECTED || to == ClientRequestStatus.COMPLETED;
        }
        if (from == ClientRequestStatus.APPROVED) {
            return to == ClientRequestStatus.COMPLETED || to == ClientRequestStatus.REJECTED;
        }
        return false;
    }

    private void appendLog(ClientRequestEntity req,
                           ClientRequestStatus from,
                           ClientRequestStatus to,
                           String user,
                           String note) {
        ClientRequestStatusLogEntity log = new ClientRequestStatusLogEntity();
        log.setRequest(req);
        log.setFromStatus(from);
        log.setToStatus(to);
        log.setChangedBy(user);
        log.setNote(note);
        clientRequestStatusLogRepository.save(log);
    }

    private ClientRequestDto toDto(ClientRequestEntity entity) {
        ClientRequestDto dto = new ClientRequestDto();
        dto.setId(entity.getId());
        dto.setRequestType(entity.getRequestType() != null ? entity.getRequestType().name() : null);
        dto.setStatus(entity.getStatus() != null ? entity.getStatus().name() : null);
        dto.setContainerNumber(entity.getContainer() != null ? entity.getContainer().getContainerNumber() : null);
        dto.setReason(entity.getReason());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getLastModifiedAt());
        dto.setHistory(clientRequestStatusLogRepository.findByRequestIdOrderByChangedAtAsc(entity.getId()).stream().map(h -> {
            ClientRequestHistoryItemDto item = new ClientRequestHistoryItemDto();
            item.setFromStatus(h.getFromStatus() != null ? h.getFromStatus().name() : null);
            item.setToStatus(h.getToStatus() != null ? h.getToStatus().name() : null);
            item.setChangedBy(h.getChangedBy());
            item.setNote(h.getNote());
            item.setChangedAt(h.getChangedAt());
            return item;
        }).toList());
        return dto;
    }
}
