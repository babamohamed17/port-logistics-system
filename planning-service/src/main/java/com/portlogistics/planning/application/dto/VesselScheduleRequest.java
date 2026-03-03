package com.portlogistics.planning.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.Instant;

/**
 * Request to create or update a vessel schedule.
 */
public class VesselScheduleRequest {

    @NotBlank(message = "vesselName is required")
    private String vesselName;

    @NotBlank(message = "imoNumber is required")
    private String imoNumber;

    @NotBlank(message = "voyageNumber is required")
    private String voyageNumber;

    @NotNull(message = "plannedArrival is required")
    private Instant plannedArrival;

    @NotNull(message = "plannedDeparture is required")
    private Instant plannedDeparture;

    @NotNull(message = "teuCapacity is required")
    @Positive(message = "teuCapacity must be positive")
    private Integer teuCapacity;

    private String berthId;

    public String getVesselName() {
        return vesselName;
    }

    public void setVesselName(String vesselName) {
        this.vesselName = vesselName;
    }

    public String getImoNumber() {
        return imoNumber;
    }

    public void setImoNumber(String imoNumber) {
        this.imoNumber = imoNumber;
    }

    public String getVoyageNumber() {
        return voyageNumber;
    }

    public void setVoyageNumber(String voyageNumber) {
        this.voyageNumber = voyageNumber;
    }

    public Instant getPlannedArrival() {
        return plannedArrival;
    }

    public void setPlannedArrival(Instant plannedArrival) {
        this.plannedArrival = plannedArrival;
    }

    public Instant getPlannedDeparture() {
        return plannedDeparture;
    }

    public void setPlannedDeparture(Instant plannedDeparture) {
        this.plannedDeparture = plannedDeparture;
    }

    public Integer getTeuCapacity() {
        return teuCapacity;
    }

    public void setTeuCapacity(Integer teuCapacity) {
        this.teuCapacity = teuCapacity;
    }

    public String getBerthId() {
        return berthId;
    }

    public void setBerthId(String berthId) {
        this.berthId = berthId;
    }
}
