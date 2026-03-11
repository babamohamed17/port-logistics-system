package com.portlogistics.operations.application.dto;

import jakarta.validation.constraints.Size;

/**
 * Request to update container attributes (type, size, owner, weight).
 * Only non-null fields are updated.
 */
public class UpdateContainerRequest {

    @Size(max = 16)
    private String type;

    @Size(max = 8)
    private String size;

    @Size(max = 64)
    private String owner;

    /** Optional: client ID to associate the container with. Set to null to clear. */
    private Long clientId;

    private Integer weightKg;

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getSize() {
        return size;
    }

    public void setSize(String size) {
        this.size = size;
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

    public Integer getWeightKg() {
        return weightKg;
    }

    public void setWeightKg(Integer weightKg) {
        this.weightKg = weightKg;
    }
}
