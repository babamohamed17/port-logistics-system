package com.portlogistics.operations.application.dto;

/**
 * Summary of a vessel for list/selection (e.g. assign container to vessel).
 */
public class VesselListItemDto {
    private Long id;
    private String vesselName;
    private String imoNumber;
    private String voyageNumber;
    private String status;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getVesselName() { return vesselName; }
    public void setVesselName(String vesselName) { this.vesselName = vesselName; }
    public String getImoNumber() { return imoNumber; }
    public void setImoNumber(String imoNumber) { this.imoNumber = imoNumber; }
    public String getVoyageNumber() { return voyageNumber; }
    public void setVoyageNumber(String voyageNumber) { this.voyageNumber = voyageNumber; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
