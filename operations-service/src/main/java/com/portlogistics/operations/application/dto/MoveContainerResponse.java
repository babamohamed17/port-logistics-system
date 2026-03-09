package com.portlogistics.operations.application.dto;

import com.portlogistics.operations.domain.ContainerStatus;
import com.portlogistics.operations.domain.MovementStatus;
import com.portlogistics.operations.domain.MovementType;

/**
 * Response after move-container: movement recorded, container and slots updated.
 */
public class MoveContainerResponse {

    private Long movementId;
    private Long containerId;
    private String containerNumber;
    private MovementType movementType;
    private MovementStatus movementStatus;
    private ContainerStatus containerStatus;
    private String fromSlotCode;
    private String toSlotCode;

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

    public MovementType getMovementType() {
        return movementType;
    }

    public void setMovementType(MovementType movementType) {
        this.movementType = movementType;
    }

    public MovementStatus getMovementStatus() {
        return movementStatus;
    }

    public void setMovementStatus(MovementStatus movementStatus) {
        this.movementStatus = movementStatus;
    }

    public ContainerStatus getContainerStatus() {
        return containerStatus;
    }

    public void setContainerStatus(ContainerStatus containerStatus) {
        this.containerStatus = containerStatus;
    }

    public String getFromSlotCode() {
        return fromSlotCode;
    }

    public void setFromSlotCode(String fromSlotCode) {
        this.fromSlotCode = fromSlotCode;
    }

    public String getToSlotCode() {
        return toSlotCode;
    }

    public void setToSlotCode(String toSlotCode) {
        this.toSlotCode = toSlotCode;
    }
}
