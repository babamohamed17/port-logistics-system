package com.portlogistics.operations.application.dto;

import java.time.Instant;

/**
 * Single movement row for the "all movements" list (terminal-wide traceability).
 */
public class MovementListItemDto {

    private Long id;
    private String containerNumber;
    private String movementType;
    private String status;
    private String fromSlotCode;
    private String toSlotCode;
    private String vesselName;
    private Instant completedAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getContainerNumber() {
        return containerNumber;
    }

    public void setContainerNumber(String containerNumber) {
        this.containerNumber = containerNumber;
    }

    public String getMovementType() {
        return movementType;
    }

    public void setMovementType(String movementType) {
        this.movementType = movementType;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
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

    public String getVesselName() {
        return vesselName;
    }

    public void setVesselName(String vesselName) {
        this.vesselName = vesselName;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(Instant completedAt) {
        this.completedAt = completedAt;
    }
}
