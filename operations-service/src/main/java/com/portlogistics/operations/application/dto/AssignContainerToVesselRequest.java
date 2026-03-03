package com.portlogistics.operations.application.dto;

import com.portlogistics.operations.domain.AssignmentType;
import jakarta.validation.constraints.NotNull;

/**
 * Request to assign a container to a vessel (load or discharge).
 */
public class AssignContainerToVesselRequest {

    /**
     * Container by ID or by container number (prefer id if both set).
     */
    private Long containerId;
    private String containerNumber;

    @NotNull(message = "vesselId is required")
    private Long vesselId;

    @NotNull(message = "assignmentType must be LOAD or DISCHARGE")
    private AssignmentType assignmentType;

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

    public Long getVesselId() {
        return vesselId;
    }

    public void setVesselId(Long vesselId) {
        this.vesselId = vesselId;
    }

    public AssignmentType getAssignmentType() {
        return assignmentType;
    }

    public void setAssignmentType(AssignmentType assignmentType) {
        this.assignmentType = assignmentType;
    }
}
