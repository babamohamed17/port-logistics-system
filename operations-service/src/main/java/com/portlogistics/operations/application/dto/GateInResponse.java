package com.portlogistics.operations.application.dto;

import com.portlogistics.operations.domain.ContainerStatus;

/**
 * Response after gate-in: movement and container state.
 */
public class GateInResponse {

    private Long movementId;
    private Long containerId;
    private String containerNumber;
    private ContainerStatus containerStatus;
    private String slotCode; // null if no target slot

    public Long getMovementId() {
        return movementId;
    }

    public void setMovementId(Long movementId) {
        this.movementId = movementId;
    }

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

    public ContainerStatus getContainerStatus() {
        return containerStatus;
    }

    public void setContainerStatus(ContainerStatus containerStatus) {
        this.containerStatus = containerStatus;
    }

    public String getSlotCode() {
        return slotCode;
    }

    public void setSlotCode(String slotCode) {
        this.slotCode = slotCode;
    }
}
