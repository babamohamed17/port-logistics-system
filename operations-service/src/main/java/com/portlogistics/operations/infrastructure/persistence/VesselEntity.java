package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.VesselStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

/**
 * Vessel call at the terminal (one visit). Tracks ETA/ATA/ETD/ATD and operational state.
 */
@Entity
@Table(name = "vessel", indexes = {
    @Index(name = "idx_vessel_imo_voyage", columnList = "imo_number, voyage_number"),
    @Index(name = "idx_vessel_status", columnList = "status"),
    @Index(name = "idx_vessel_eta", columnList = "eta")
})
public class VesselEntity extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    private Long version;

    @NotBlank
    @Column(name = "vessel_name", nullable = false, length = 128)
    private String vesselName;

    @NotBlank
    @Column(name = "imo_number", nullable = false, length = 20)
    private String imoNumber;

    @NotBlank
    @Column(name = "voyage_number", nullable = false, length = 32)
    private String voyageNumber;

    @Column(name = "berth_id", length = 32)
    private String berthId;

    @Column(name = "eta")
    private Instant eta;

    @Column(name = "ata")
    private Instant ata;

    @Column(name = "etd")
    private Instant etd;

    @Column(name = "atd")
    private Instant atd;

    @Column(name = "last_eta_predicted_hours")
    private Double lastEtaPredictedHours;

    @Column(name = "last_eta_confidence_score")
    private Double lastEtaConfidenceScore;

    @Column(name = "last_eta_predicted_at")
    private Instant lastEtaPredictedAt;

    @Column(name = "last_eta_source", length = 32)
    private String lastEtaSource;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private VesselStatus status = VesselStatus.EXPECTED;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getVersion() {
        return version;
    }

    public void setVersion(Long version) {
        this.version = version;
    }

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

    public String getBerthId() {
        return berthId;
    }

    public void setBerthId(String berthId) {
        this.berthId = berthId;
    }

    public Instant getEta() {
        return eta;
    }

    public void setEta(Instant eta) {
        this.eta = eta;
    }

    public Instant getAta() {
        return ata;
    }

    public void setAta(Instant ata) {
        this.ata = ata;
    }

    public Instant getEtd() {
        return etd;
    }

    public void setEtd(Instant etd) {
        this.etd = etd;
    }

    public Instant getAtd() {
        return atd;
    }

    public void setAtd(Instant atd) {
        this.atd = atd;
    }

    public Double getLastEtaPredictedHours() {
        return lastEtaPredictedHours;
    }

    public void setLastEtaPredictedHours(Double lastEtaPredictedHours) {
        this.lastEtaPredictedHours = lastEtaPredictedHours;
    }

    public Double getLastEtaConfidenceScore() {
        return lastEtaConfidenceScore;
    }

    public void setLastEtaConfidenceScore(Double lastEtaConfidenceScore) {
        this.lastEtaConfidenceScore = lastEtaConfidenceScore;
    }

    public Instant getLastEtaPredictedAt() {
        return lastEtaPredictedAt;
    }

    public void setLastEtaPredictedAt(Instant lastEtaPredictedAt) {
        this.lastEtaPredictedAt = lastEtaPredictedAt;
    }

    public String getLastEtaSource() {
        return lastEtaSource;
    }

    public void setLastEtaSource(String lastEtaSource) {
        this.lastEtaSource = lastEtaSource;
    }

    public VesselStatus getStatus() {
        return status;
    }

    public void setStatus(VesselStatus status) {
        this.status = status;
    }
}
