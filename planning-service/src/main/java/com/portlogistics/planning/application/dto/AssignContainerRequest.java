package com.portlogistics.planning.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * Request to assign a container to a vessel schedule. TEU derived from size if not provided (20=1, 40=2).
 */
public class AssignContainerRequest {

    @NotBlank(message = "containerNumber is required")
    private String containerNumber;

    /**
     * Optional: TEU for this container (1 for 20ft, 2 for 40ft). If not set, derived from size.
     */
    @Positive
    private Integer teu;

    /**
     * Optional: container size "20" or "40" to derive TEU when teu is not set.
     */
    private String size;

    public String getContainerNumber() {
        return containerNumber;
    }

    public void setContainerNumber(String containerNumber) {
        this.containerNumber = containerNumber;
    }

    public Integer getTeu() {
        return teu;
    }

    public void setTeu(Integer teu) {
        this.teu = teu;
    }

    public String getSize() {
        return size;
    }

    public void setSize(String size) {
        this.size = size;
    }
}
