package com.portlogistics.operations.application.service;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.portlogistics.operations.application.dto.PredictEtaRequestDto;
import com.portlogistics.operations.application.dto.PredictEtaResponseDto;
import com.portlogistics.operations.domain.InvalidOperationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Service
public class EtaPredictionService {

    private final RestTemplate restTemplate;
    private final String etaServiceBaseUrl;

    public EtaPredictionService(
            RestTemplate restTemplate,
            @Value("${portlogistics.ai-eta.base-url:http://localhost:8090}") String etaServiceBaseUrl
    ) {
        this.restTemplate = restTemplate;
        this.etaServiceBaseUrl = etaServiceBaseUrl;
    }

    public PredictEtaResponseDto predict(PredictEtaRequestDto request) {
        String url = etaServiceBaseUrl + "/predict-eta";
        Map<String, Object> body = Map.of(
                "distance", request.getDistance(),
                "speed", request.getSpeed(),
                "weather", request.getWeather().trim().toLowerCase(),
                "traffic", request.getTraffic().trim().toLowerCase()
        );
        try {
            ResponseEntity<AiEtaResponse> response = restTemplate.postForEntity(url, body, AiEtaResponse.class);
            AiEtaResponse value = response.getBody();
            if (value == null || value.etaPredicted == null) {
                throw new InvalidOperationException("ETA service returned empty prediction");
            }
            PredictEtaResponseDto dto = new PredictEtaResponseDto();
            dto.setEtaPredicted(value.etaPredicted);
            dto.setConfidenceScore(value.confidenceScore);
            return dto;
        } catch (Exception ex) {
            throw new InvalidOperationException("Failed to get ETA prediction: " + ex.getMessage(), ex);
        }
    }

    private static class AiEtaResponse {
        @JsonProperty("eta_predicted")
        private Double etaPredicted;
        @JsonProperty("confidence_score")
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
}
