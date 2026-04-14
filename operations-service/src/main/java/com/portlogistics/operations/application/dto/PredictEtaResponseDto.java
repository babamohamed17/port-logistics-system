package com.portlogistics.operations.application.dto;

public class PredictEtaResponseDto {

    private Double etaPredicted;
    private Double confidenceScore;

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
}
