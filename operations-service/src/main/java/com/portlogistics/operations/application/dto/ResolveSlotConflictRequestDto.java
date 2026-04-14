package com.portlogistics.operations.application.dto;

import jakarta.validation.constraints.NotBlank;

public class ResolveSlotConflictRequestDto {
    @NotBlank
    private String containerNumber;
    @NotBlank
    private String targetSlotCode;

    public String getContainerNumber() { return containerNumber; }
    public void setContainerNumber(String containerNumber) { this.containerNumber = containerNumber; }
    public String getTargetSlotCode() { return targetSlotCode; }
    public void setTargetSlotCode(String targetSlotCode) { this.targetSlotCode = targetSlotCode; }
}
