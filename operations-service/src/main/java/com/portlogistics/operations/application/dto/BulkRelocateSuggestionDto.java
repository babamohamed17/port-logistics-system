package com.portlogistics.operations.application.dto;

public class BulkRelocateSuggestionDto {
    private Long containerId;
    private String containerNumber;
    private String fromSlotCode;
    private String toSlotCode;
    private String reason;

    public Long getContainerId() { return containerId; }
    public void setContainerId(Long containerId) { this.containerId = containerId; }
    public String getContainerNumber() { return containerNumber; }
    public void setContainerNumber(String containerNumber) { this.containerNumber = containerNumber; }
    public String getFromSlotCode() { return fromSlotCode; }
    public void setFromSlotCode(String fromSlotCode) { this.fromSlotCode = fromSlotCode; }
    public String getToSlotCode() { return toSlotCode; }
    public void setToSlotCode(String toSlotCode) { this.toSlotCode = toSlotCode; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}
