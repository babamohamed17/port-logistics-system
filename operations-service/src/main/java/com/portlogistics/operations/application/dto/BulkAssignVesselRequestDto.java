package com.portlogistics.operations.application.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public class BulkAssignVesselRequestDto {
    @NotNull
    private Long vesselId;
    @NotEmpty
    private List<String> containerNumbers;

    public Long getVesselId() { return vesselId; }
    public void setVesselId(Long vesselId) { this.vesselId = vesselId; }
    public List<String> getContainerNumbers() { return containerNumbers; }
    public void setContainerNumbers(List<String> containerNumbers) { this.containerNumbers = containerNumbers; }
}
