package com.portlogistics.planning.application.dto;

import java.time.Instant;
import java.util.List;

/**
 * Vessel schedule with computed load percentage and planned loads.
 */
public class VesselScheduleResponse {

    private Long id;
    private String vesselName;
    private String imoNumber;
    private String voyageNumber;
    private Instant plannedArrival;
    private Instant plannedDeparture;
    private Integer teuCapacity;
    private String berthId;
    private Double distanceKm;
    private Double speedKmh;
    private String weather;
    private String traffic;
    private Double etaPredictedHours;
    private Double etaConfidenceScore;
    private Instant etaPredictedAt;
    private String etaSource;
    private String etaModelVersion;
    private long teuAssigned;
    private double loadPercentage;
    private List<PlannedLoadItem> plannedLoads;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public String getEtaModelVersion() {
        return etaModelVersion;
    }

    public void setEtaModelVersion(String etaModelVersion) {
        this.etaModelVersion = etaModelVersion;
    }

    public long getTeuAssigned() {
        return teuAssigned;
    }

    public void setTeuAssigned(long teuAssigned) {
        this.teuAssigned = teuAssigned;
    }

    public double getLoadPercentage() {
        return loadPercentage;
    }

    public void setLoadPercentage(double loadPercentage) {
        this.loadPercentage = loadPercentage;
    }

    public List<PlannedLoadItem> getPlannedLoads() {
        return plannedLoads;
    }

    public void setPlannedLoads(List<PlannedLoadItem> plannedLoads) {
        this.plannedLoads = plannedLoads;
    }

    public static class PlannedLoadItem {
        private Long id;
        private String containerNumber;
        private Integer teu;

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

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
    }
}
