package com.portlogistics.operations.application.service;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.portlogistics.operations.application.dto.PredictEtaRequestDto;
import com.portlogistics.operations.application.dto.PredictEtaResponseDto;
import com.portlogistics.operations.domain.InvalidOperationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.Instant;
import java.util.Map;

@Service
public class EtaPredictionService {

    private static final Logger log = LoggerFactory.getLogger(EtaPredictionService.class);
    private static final String ETA_SOURCE = "AI_ETA_SERVICE";

    private final RestTemplate restTemplate;
    private final String etaServiceBaseUrl;
    private final String modelVersion;

    @Autowired
    public EtaPredictionService(
            RestTemplate restTemplate,
            @Value("${portlogistics.ai-eta.base-url:http://localhost:8090}") String etaServiceBaseUrl,
            @Value("${portlogistics.ai-eta.model-version:random-forest-v1}") String modelVersion
    ) {
        this.restTemplate = restTemplate;
        this.etaServiceBaseUrl = etaServiceBaseUrl;
        this.modelVersion = modelVersion;
    }

    public EtaPredictionService(RestTemplate restTemplate, String etaServiceBaseUrl) {
        this(restTemplate, etaServiceBaseUrl, "random-forest-v1");
    }

    public PredictEtaResponseDto predict(PredictEtaRequestDto request) {
        String url = etaServiceBaseUrl + "/predict-eta";
        Map<String, Object> body = Map.of(
                "distance", request.getDistance(),
                "speed", request.getSpeed(),
                "weather", request.getWeather().trim().toLowerCase(),
                "traffic", request.getTraffic().trim().toLowerCase()
        );
        long startNs = System.nanoTime();
        try {
            ResponseEntity<AiEtaResponse> response = restTemplate.postForEntity(url, body, AiEtaResponse.class);
            AiEtaResponse value = response.getBody();
            if (value == null || value.etaPredicted == null) {
                throw new InvalidOperationException("ETA service returned empty prediction");
            }
            PredictEtaResponseDto dto = new PredictEtaResponseDto();
            dto.setEtaPredicted(value.etaPredicted);
            dto.setConfidenceScore(value.confidenceScore);
            dto.setEtaSource(ETA_SOURCE);
            dto.setEtaPredictedAt(Instant.now());
            dto.setModelVersion(modelVersion);
            long durationMs = (System.nanoTime() - startNs) / 1_000_000L;
            log.info(
                    "ai_eta_upstream_ok url={} duration_ms={} eta_predicted={} source={} model_version={}",
                    url,
                    durationMs,
                    value.etaPredicted,
                    ETA_SOURCE,
                    modelVersion);
            return dto;
        } catch (Exception ex) {
            long durationMs = (System.nanoTime() - startNs) / 1_000_000L;
            log.warn("ai_eta_upstream_fail url={} duration_ms={} error={}", url, durationMs, ex.getMessage());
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
