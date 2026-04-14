package com.portlogistics.planning.infrastructure.persistence;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.Instant;

/**
 * Planned vessel call: arrival/departure and TEU capacity for load planning.
 */
@Entity
@Table(name = "vessel_schedule", indexes = {
    @Index(name = "idx_vessel_schedule_voyage", columnList = "imo_number, voyage_number"),
    @Index(name = "idx_vessel_schedule_arrival", columnList = "planned_arrival")
})
public class VesselScheduleEntity extends AuditableEntity {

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

    @NotNull
    @Column(name = "planned_arrival", nullable = false)
    private Instant plannedArrival;

    @NotNull
    @Column(name = "planned_departure", nullable = false)
    private Instant plannedDeparture;

    /**
     * Maximum TEU that can be loaded (20ft = 1 TEU, 40ft = 2 TEU).
     */
    @NotNull
    @Positive
    @Column(name = "teu_capacity", nullable = false)
    private Integer teuCapacity;

    @Column(name = "berth_id", length = 32)
    private String berthId;

    @Column(name = "distance_km")
    private Double distanceKm;

    @Column(name = "speed_kmh")
    private Double speedKmh;

    @Column(name = "weather", length = 16)
    private String weather;

    @Column(name = "traffic", length = 16)
    private String traffic;

    @Column(name = "eta_predicted_hours")
    private Double etaPredictedHours;

    @Column(name = "eta_confidence_score")
    private Double etaConfidenceScore;

    @Column(name = "eta_predicted_at")
    private Instant etaPredictedAt;

    @Column(name = "eta_source", length = 32)
    private String etaSource;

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

    public Double getDistanceKm() {
        return distanceKm;
    }

    public void setDistanceKm(Double distanceKm) {
        this.distanceKm = distanceKm;
    }

    public Double getSpeedKmh() {
        return speedKmh;
    }

    public void setSpeedKmh(Double speedKmh) {
        this.speedKmh = speedKmh;
    }

    public String getWeather() {
        return weather;
    }

    public void setWeather(String weather) {
        this.weather = weather;
    }

    public String getTraffic() {
        return traffic;
    }

    public void setTraffic(String traffic) {
        this.traffic = traffic;
    }

    public Double getEtaPredictedHours() {
        return etaPredictedHours;
    }

    public void setEtaPredictedHours(Double etaPredictedHours) {
        this.etaPredictedHours = etaPredictedHours;
    }

    public Double getEtaConfidenceScore() {
        return etaConfidenceScore;
    }

    public void setEtaConfidenceScore(Double etaConfidenceScore) {
        this.etaConfidenceScore = etaConfidenceScore;
    }

    public Instant getEtaPredictedAt() {
        return etaPredictedAt;
    }

    public void setEtaPredictedAt(Instant etaPredictedAt) {
        this.etaPredictedAt = etaPredictedAt;
    }

    public String getEtaSource() {
        return etaSource;
    }

    public void setEtaSource(String etaSource) {
        this.etaSource = etaSource;
    }
}
