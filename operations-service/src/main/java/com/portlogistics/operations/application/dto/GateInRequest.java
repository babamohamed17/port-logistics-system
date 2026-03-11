package com.portlogistics.operations.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request for gate-in: container enters the terminal. Creates container if new, records movement.
 */
public class GateInRequest {

    @NotBlank(message = "containerNumber is required")
    @Size(max = 20)
    private String containerNumber;

    @Size(max = 8)
    private String size = "40";

    @Size(max = 16)
    private String type = "DRY";

    private Integer weightKg;

    @Size(max = 64)
    private String owner;

    /** Optional: client ID to associate the container with a client. */
    private Long clientId;

    /**
     * Optional: target yard slot to stack the container. If omitted, container remains RECEIVED (no slot).
     */
    @Size(max = 32)
    private String targetSlotCode;

    public String getContainerNumber() {
        return containerNumber;
    }

    public void setContainerNumber(String containerNumber) {
        this.containerNumber = containerNumber;
    }

    public String getSize() {
        return size;
    }

    public void setSize(String size) {
        this.size = size;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public Integer getWeightKg() {
        return weightKg;
    }

    public void setWeightKg(Integer weightKg) {
        this.weightKg = weightKg;
    }

    public String getOwner() {
        return owner;
    }

    public void setOwner(String owner) {
        this.owner = owner;
    }

    public Long getClientId() {
        return clientId;
    }

    public void setClientId(Long clientId) {
        this.clientId = clientId;
    }

    public String getTargetSlotCode() {
        return targetSlotCode;
    }

    public void setTargetSlotCode(String targetSlotCode) {
        this.targetSlotCode = targetSlotCode;
    }
}
