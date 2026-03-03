package com.portlogistics.operations.application.dto;

import com.portlogistics.operations.domain.ContainerStatus;

import java.time.Instant;

/**
 * Response after gate-out: movement recorded, container status GATED_OUT.
 */
public class GateOutResponse {

    private Long movementId;
    private Long containerId;
    private String containerNumber;
    private ContainerStatus containerStatus;
    private Instant gatedOutAt;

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

    public Instant getGatedOutAt() {
        return gatedOutAt;
    }

    public void setGatedOutAt(Instant gatedOutAt) {
        this.gatedOutAt = gatedOutAt;
    }
}
