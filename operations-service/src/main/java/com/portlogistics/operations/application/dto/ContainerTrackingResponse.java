package com.portlogistics.operations.application.dto;

import com.portlogistics.operations.domain.ContainerStatus;

import java.time.Instant;
import java.util.List;

/**
 * Read-only container tracking: container info + recent movements for dashboard.
 */
public class ContainerTrackingResponse {

    private Long containerId;
    private String containerNumber;
    private String size;
    private String type;
    private ContainerStatus status;
    private String owner;
    private Long clientId;
    private String clientName;
    private String currentSlotCode;
    private Instant receivedAt;
    private Instant gatedOutAt;
    private Double lastEtaPredictedHours;
    private Double lastEtaConfidenceScore;
    private Instant lastEtaPredictedAt;
    private String lastEtaSource;
    private List<MovementItem> movements;

    public Long getContainerId() {
        return containerId;
    }

    public void setContainerId(Long containerId) {
        this.containerId = containerId;
    }

    public String getContainerNumber() {
        return containerNumber;
    }

    public void setContainerNumber(String containerNumber) {
        this.containerNumber = containerNumber;
    }

    public String getSize() {
        return size;
    }

    public void setSize(String size) {
        this.size = size;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public ContainerStatus getStatus() {
        return status;
    }

    public void setStatus(ContainerStatus status) {
        this.status = status;
    }

    public String getOwner() {
        return owner;
    }

    public void setOwner(String owner) {
        this.owner = owner;
    }

    public Long getClientId() { return clientId; }
    public void setClientId(Long clientId) { this.clientId = clientId; }
    public String getClientName() { return clientName; }
    public void setClientName(String clientName) { this.clientName = clientName; }

    public String getCurrentSlotCode() {
        return currentSlotCode;
    }

    public void setCurrentSlotCode(String currentSlotCode) {
        this.currentSlotCode = currentSlotCode;
    }

    public Instant getReceivedAt() {
        return receivedAt;
    }

    public void setReceivedAt(Instant receivedAt) {
        this.receivedAt = receivedAt;
    }

    public Instant getGatedOutAt() {
        return gatedOutAt;
    }

    public void setGatedOutAt(Instant gatedOutAt) {
        this.gatedOutAt = gatedOutAt;
    }

    public Double getLastEtaPredictedHours() {
        return lastEtaPredictedHours;
    }

    public void setLastEtaPredictedHours(Double lastEtaPredictedHours) {
        this.lastEtaPredictedHours = lastEtaPredictedHours;
    }

    public Double getLastEtaConfidenceScore() {
        return lastEtaConfidenceScore;
    }

    public void setLastEtaConfidenceScore(Double lastEtaConfidenceScore) {
        this.lastEtaConfidenceScore = lastEtaConfidenceScore;
    }

    public Instant getLastEtaPredictedAt() {
        return lastEtaPredictedAt;
    }

    public void setLastEtaPredictedAt(Instant lastEtaPredictedAt) {
        this.lastEtaPredictedAt = lastEtaPredictedAt;
    }

    public String getLastEtaSource() {
        return lastEtaSource;
    }

    public void setLastEtaSource(String lastEtaSource) {
        this.lastEtaSource = lastEtaSource;
    }

    public List<MovementItem> getMovements() {
        return movements;
    }

    public void setMovements(List<MovementItem> movements) {
        this.movements = movements;
    }

    public static class MovementItem {
        private Long id;
        private String movementType;
        private String status;
        private String fromSlotCode;
        private String toSlotCode;
        private String vesselName;
        private Instant completedAt;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getMovementType() { return movementType; }
        public void setMovementType(String movementType) { this.movementType = movementType; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getFromSlotCode() { return fromSlotCode; }
        public void setFromSlotCode(String fromSlotCode) { this.fromSlotCode = fromSlotCode; }
        public String getToSlotCode() { return toSlotCode; }
        public void setToSlotCode(String toSlotCode) { this.toSlotCode = toSlotCode; }
        public String getVesselName() { return vesselName; }
        public void setVesselName(String vesselName) { this.vesselName = vesselName; }
        public Instant getCompletedAt() { return completedAt; }
        public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
    }
}
