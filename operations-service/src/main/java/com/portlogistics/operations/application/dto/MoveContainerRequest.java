package com.portlogistics.operations.application.dto;

import com.portlogistics.operations.domain.MovementType;
import jakarta.validation.constraints.NotNull;

/**
 * Request to execute a physical move: RELOCATE (yard-to-yard), LOAD (to vessel), or DISCHARGE (from vessel).
 */
public class MoveContainerRequest {

    @NotNull(message = "containerId is required")
    private Long containerId;

    @NotNull(message = "movementType is required (RELOCATE, LOAD, DISCHARGE)")
    private MovementType movementType;

    /**
     * For RELOCATE and LOAD: slot the container is moving from. For LOAD can be omitted (use container's current slot).
     */
    private Long fromSlotId;

    /**
     * For RELOCATE and DISCHARGE: slot the container is moving to.
     */
    private Long toSlotId;

    /**
     * For LOAD and DISCHARGE: the vessel.
     */
    private Long vesselId;

    public Long getContainerId() {
        return containerId;
    }

    public void setContainerId(Long containerId) {
        this.containerId = containerId;
    }

    public MovementType getMovementType() {
        return movementType;
    }

    public void setMovementType(MovementType movementType) {
        this.movementType = movementType;
    }

    public Long getFromSlotId() {
        return fromSlotId;
    }

    public void setFromSlotId(Long fromSlotId) {
        this.fromSlotId = fromSlotId;
    }

    public Long getToSlotId() {
        return toSlotId;
    }

    public void setToSlotId(Long toSlotId) {
        this.toSlotId = toSlotId;
    }

    public Long getVesselId() {
        return vesselId;
    }

    public void setVesselId(Long vesselId) {
        this.vesselId = vesselId;
    }
}
