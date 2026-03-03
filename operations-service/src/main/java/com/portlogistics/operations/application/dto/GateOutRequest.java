package com.portlogistics.operations.application.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Request for gate-out: container leaves the terminal. Can identify container by id or number.
 */
public class GateOutRequest {

    private Long containerId;
    private String containerNumber;

    /**
     * At least one of containerId or containerNumber must be set.
     */
    public boolean hasIdentifier() {
        return containerId != null || (containerNumber != null && !containerNumber.isBlank());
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
}
