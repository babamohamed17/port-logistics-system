package com.portlogistics.operations.application.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Request to update a yard slot status (FREE, BLOCKED, MAINTENANCE).
 * OCCUPIED is set automatically when a container is placed in the slot.
 */
public class UpdateSlotStatusRequest {

    @NotBlank
    private String status;

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
