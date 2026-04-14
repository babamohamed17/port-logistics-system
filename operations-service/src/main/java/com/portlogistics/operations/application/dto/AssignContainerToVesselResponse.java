package com.portlogistics.operations.application.dto;

import com.portlogistics.operations.domain.AssignmentStatus;
import com.portlogistics.operations.domain.AssignmentType;

/**
 * Response after assigning container to vessel.
 */
public class AssignContainerToVesselResponse {

    private Long assignmentId;
    private Long containerId;
    private Long vesselId;
    private AssignmentType assignmentType;
    private AssignmentStatus status;
    private Boolean etaAutoTriggered;
    private Double etaPredictedHours;
    private Double etaConfidenceScore;

    public Long getAssignmentId() {
        return assignmentId;
    }

    public void setAssignmentId(Long assignmentId) {
        this.assignmentId = assignmentId;
    }

    public Long getContainerId() {
        return containerId;
    }

    public void setContainerId(Long containerId) {
        this.containerId = containerId;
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

    public AssignmentStatus getStatus() {
        return status;
    }

    public void setStatus(AssignmentStatus status) {
        this.status = status;
    }

    public Boolean getEtaAutoTriggered() {
        return etaAutoTriggered;
    }

    public void setEtaAutoTriggered(Boolean etaAutoTriggered) {
        this.etaAutoTriggered = etaAutoTriggered;
    }

    public Double getEtaPredictedHours() {
        return etaPredictedHours;
    }

    public void setEtaPredictedHours(Double etaPredictedHours) {
        this.etaPredictedHours = etaPredictedHours;
    }

    public Double getEtaConfidenceScore() {
        return etaConfidenceScore;
    }

    public void setEtaConfidenceScore(Double etaConfidenceScore) {
        this.etaConfidenceScore = etaConfidenceScore;
    }
}
