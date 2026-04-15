package com.portlogistics.operations.application.dto;

import java.time.Instant;

/**
 * Full vessel details for edit form.
 */
public class VesselDetailDto extends VesselListItemDto {

    private String berthId;
    private Instant eta;
    private Instant ata;
    private Instant etd;
    private Instant atd;
    private Double lastEtaPredictedHours;
    private Double lastEtaConfidenceScore;
    private Instant lastEtaPredictedAt;
    private String lastEtaSource;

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
    public Double getLastEtaPredictedHours() { return lastEtaPredictedHours; }
    public void setLastEtaPredictedHours(Double lastEtaPredictedHours) { this.lastEtaPredictedHours = lastEtaPredictedHours; }
    public Double getLastEtaConfidenceScore() { return lastEtaConfidenceScore; }
    public void setLastEtaConfidenceScore(Double lastEtaConfidenceScore) { this.lastEtaConfidenceScore = lastEtaConfidenceScore; }
    public Instant getLastEtaPredictedAt() { return lastEtaPredictedAt; }
    public void setLastEtaPredictedAt(Instant lastEtaPredictedAt) { this.lastEtaPredictedAt = lastEtaPredictedAt; }
    public String getLastEtaSource() { return lastEtaSource; }
    public void setLastEtaSource(String lastEtaSource) { this.lastEtaSource = lastEtaSource; }
}
