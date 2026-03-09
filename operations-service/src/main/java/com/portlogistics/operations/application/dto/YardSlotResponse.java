package com.portlogistics.operations.application.dto;

/**
 * Yard slot with optional container occupant info for terminal visualization.
 */
public class YardSlotResponse {

    private Long id;
    private String slotCode;
    private String zone;
    private String stack;
    private Integer tier;
    private String row;
    private String status; // FREE, OCCUPIED, BLOCKED, MAINTENANCE

    private Long containerId;
    private String containerNumber;
    private String containerSize;
    private String containerType;
    private String containerStatus;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSlotCode() { return slotCode; }
    public void setSlotCode(String slotCode) { this.slotCode = slotCode; }
    public String getZone() { return zone; }
    public void setZone(String zone) { this.zone = zone; }
    public String getStack() { return stack; }
    public void setStack(String stack) { this.stack = stack; }
    public Integer getTier() { return tier; }
    public void setTier(Integer tier) { this.tier = tier; }
    public String getRow() { return row; }
    public void setRow(String row) { this.row = row; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Long getContainerId() { return containerId; }
    public void setContainerId(Long containerId) { this.containerId = containerId; }
    public String getContainerNumber() { return containerNumber; }
    public void setContainerNumber(String containerNumber) { this.containerNumber = containerNumber; }
    public String getContainerSize() { return containerSize; }
    public void setContainerSize(String containerSize) { this.containerSize = containerSize; }
    public String getContainerType() { return containerType; }
    public void setContainerType(String containerType) { this.containerType = containerType; }
    public String getContainerStatus() { return containerStatus; }
    public void setContainerStatus(String containerStatus) { this.containerStatus = containerStatus; }
}
