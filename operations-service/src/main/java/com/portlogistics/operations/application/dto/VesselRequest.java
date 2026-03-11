package com.portlogistics.operations.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/**
 * Create or update vessel (operations-service).
 */
public class VesselRequest {

    @NotBlank(message = "vesselName is required")
    @Size(max = 128)
    private String vesselName;

    @NotBlank(message = "imoNumber is required")
    @Size(max = 20)
    private String imoNumber;

    @NotBlank(message = "voyageNumber is required")
    @Size(max = 32)
    private String voyageNumber;

    @Size(max = 32)
    private String berthId;

    private Instant eta;
    private Instant ata;
    private Instant etd;
    private Instant atd;

    private String status; // VesselStatus name, optional

    public String getVesselName() { return vesselName; }
    public void setVesselName(String vesselName) { this.vesselName = vesselName; }
    public String getImoNumber() { return imoNumber; }
    public void setImoNumber(String imoNumber) { this.imoNumber = imoNumber; }
    public String getVoyageNumber() { return voyageNumber; }
    public void setVoyageNumber(String voyageNumber) { this.voyageNumber = voyageNumber; }
    public String getBerthId() { return berthId; }
    public void setBerthId(String berthId) { this.berthId = berthId; }
    public Instant getEta() { return eta; }
    public void setEta(Instant eta) { this.eta = eta; }
    public Instant getAta() { return ata; }
    public void setAta(Instant ata) { this.ata = ata; }
    public Instant getEtd() { return etd; }
    public void setEtd(Instant etd) { this.etd = etd; }
    public Instant getAtd() { return atd; }
    public void setAtd(Instant atd) { this.atd = atd; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
