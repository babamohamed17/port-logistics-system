package com.portlogistics.operations.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Request to create a new yard slot (park position).
 */
public class CreateSlotRequest {

    @NotBlank
    @Size(max = 32)
    private String slotCode;

    @NotBlank
    @Size(max = 16)
    private String zone;

    @NotBlank
    @Size(max = 16)
    private String stack;

    @NotNull
    private Integer tier;

    @NotBlank
    @Size(max = 16)
    private String row;

    /**
     * FREE, BLOCKED, or MAINTENANCE. Defaults to FREE if null/blank.
     */
    private String status;

    public String getSlotCode() { return slotCode; }
    public void setSlotCode(String slotCode) { this.slotCode = slotCode; }
    public String getZone() { return zone; }
    public void setZone(String zone) { this.zone = zone; }
    public String getStack() { return stack; }
    public void setStack(String stack) { this.stack = stack; }
    public Integer getTier() { return tier; }
    public void setTier(Integer tier) { this.tier = tier; }
    public String getRow() { return row; }
    public void setRow(String row) { this.row = row; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
