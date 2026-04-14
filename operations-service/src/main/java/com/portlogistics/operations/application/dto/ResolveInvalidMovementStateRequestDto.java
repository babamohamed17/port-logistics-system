package com.portlogistics.operations.application.dto;

import com.portlogistics.operations.domain.MovementStatus;
import jakarta.validation.constraints.NotNull;

public class ResolveInvalidMovementStateRequestDto {
    @NotNull
    private Long movementId;
    @NotNull
    private MovementStatus targetStatus;

    public Long getMovementId() { return movementId; }
    public void setMovementId(Long movementId) { this.movementId = movementId; }
    public MovementStatus getTargetStatus() { return targetStatus; }
    public void setTargetStatus(MovementStatus targetStatus) { this.targetStatus = targetStatus; }
}
