package com.portlogistics.operations.application.dto;

import java.time.Instant;

public class PredictEtaResponseDto {

    private Double etaPredicted;
    private Double confidenceScore;
    private String etaSource;
    private Instant etaPredictedAt;
    private String modelVersion;

    public Double getEtaPredicted() {
        return etaPredicted;
    }

    public void setEtaPredicted(Double etaPredicted) {
        this.etaPredicted = etaPredicted;
    }

    public Double getConfidenceScore() {
        return confidenceScore;
    }

    public void setConfidenceScore(Double confidenceScore) {
        this.confidenceScore = confidenceScore;
    }

    public String getEtaSource() {
        return etaSource;
    }

    public void setEtaSource(String etaSource) {
        this.etaSource = etaSource;
    }

    public Instant getEtaPredictedAt() {
        return etaPredictedAt;
    }

    public void setEtaPredictedAt(Instant etaPredictedAt) {
        this.etaPredictedAt = etaPredictedAt;
    }

    public String getModelVersion() {
        return modelVersion;
    }

    public void setModelVersion(String modelVersion) {
        this.modelVersion = modelVersion;
    }
}
