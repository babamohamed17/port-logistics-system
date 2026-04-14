package com.portlogistics.planning.application.service;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.portlogistics.planning.application.dto.VesselScheduleRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;
import java.util.Optional;

@Service
public class PlanningEtaPredictionService {

    private static final Logger log = LoggerFactory.getLogger(PlanningEtaPredictionService.class);

    private final RestTemplate restTemplate;
    private final String etaServiceBaseUrl;

    public PlanningEtaPredictionService(
            @Value("${portlogistics.ai-eta.base-url:http://localhost:8090}") String etaServiceBaseUrl
    ) {
        this.restTemplate = new RestTemplate();
        this.etaServiceBaseUrl = etaServiceBaseUrl;
    }

    public Optional<EtaPrediction> predict(VesselScheduleRequest request) {
        String url = etaServiceBaseUrl + "/predict-eta";
        Map<String, Object> body = Map.of(
                "distance", request.getDistanceKm(),
                "speed", request.getSpeedKmh(),
                "weather", request.getWeather().trim().toLowerCase(),
                "traffic", request.getTraffic().trim().toLowerCase()
        );
        try {
            ResponseEntity<AiEtaResponse> response = restTemplate.postForEntity(url, body, AiEtaResponse.class);
            AiEtaResponse value = response.getBody();
            if (value == null || value.etaPredicted == null) {
                return Optional.empty();
            }
            return Optional.of(new EtaPrediction(value.etaPredicted, value.confidenceScore));
        } catch (Exception ex) {
            log.warn("planning_eta_predict_failed url={} error={}", url, ex.getMessage());
            return Optional.empty();
        }
    }

    public record EtaPrediction(Double etaPredictedHours, Double etaConfidenceScore) {}

    private static class AiEtaResponse {
        @JsonProperty("eta_predicted")
        private Double etaPredicted;
        @JsonProperty("confidence_score")
        private Double confidenceScore;
    }
}

