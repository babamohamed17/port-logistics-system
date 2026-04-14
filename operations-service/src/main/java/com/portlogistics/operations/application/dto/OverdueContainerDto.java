package com.portlogistics.operations.application.dto;

import java.time.Instant;

public class OverdueContainerDto {
    private Long containerId;
    private String containerNumber;
    private String status;
    private Instant receivedAt;
    private Long dwellHours;
    private String currentSlotCode;

    public Long getContainerId() { return containerId; }
    public void setContainerId(Long containerId) { this.containerId = containerId; }
    public String getContainerNumber() { return containerNumber; }
    public void setContainerNumber(String containerNumber) { this.containerNumber = containerNumber; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getReceivedAt() { return receivedAt; }
    public void setReceivedAt(Instant receivedAt) { this.receivedAt = receivedAt; }
    public Long getDwellHours() { return dwellHours; }
    public void setDwellHours(Long dwellHours) { this.dwellHours = dwellHours; }
    public String getCurrentSlotCode() { return currentSlotCode; }
    public void setCurrentSlotCode(String currentSlotCode) { this.currentSlotCode = currentSlotCode; }
}
