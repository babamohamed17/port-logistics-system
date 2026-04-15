package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.AssignContainerToVesselResponse;
import com.portlogistics.operations.application.dto.PredictEtaRequestDto;
import com.portlogistics.operations.application.dto.PredictEtaResponseDto;
import com.portlogistics.operations.infrastructure.persistence.ContainerRepository;
import com.portlogistics.operations.infrastructure.persistence.VesselRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;

/**
 * Optional integration hook: when a container is assigned to a vessel,
 * auto-request a mock ETA prediction and attach it to the assignment response.
 */
@Service
public class AutoEtaHookService {

    private static final Logger log = LoggerFactory.getLogger(AutoEtaHookService.class);
    private static final String SOURCE_SCHEDULE_TRIGGER = "SCHEDULE_TRIGGER";
    private static final String SOURCE_ASSIGNMENT_FALLBACK = "ASSIGNMENT_FALLBACK";

    private final EtaPredictionService etaPredictionService;
    private final ContainerRepository containerRepository;
    private final VesselRepository vesselRepository;
    private final boolean enabled;
    private final double defaultDistanceKm;
    private final double defaultSpeedKmh;
    private final String defaultWeather;
    private final String defaultTraffic;

    public AutoEtaHookService(
            EtaPredictionService etaPredictionService,
            ContainerRepository containerRepository,
            VesselRepository vesselRepository,
            @Value("${portlogistics.ai-eta.auto-hook.enabled:true}") boolean enabled,
            @Value("${portlogistics.ai-eta.auto-hook.default-distance-km:1200}") double defaultDistanceKm,
            @Value("${portlogistics.ai-eta.auto-hook.default-speed-kmh:30}") double defaultSpeedKmh,
            @Value("${portlogistics.ai-eta.auto-hook.default-weather:calm}") String defaultWeather,
            @Value("${portlogistics.ai-eta.auto-hook.default-traffic:medium}") String defaultTraffic
    ) {
        this.etaPredictionService = etaPredictionService;
        this.containerRepository = containerRepository;
        this.vesselRepository = vesselRepository;
        this.enabled = enabled;
        this.defaultDistanceKm = defaultDistanceKm;
        this.defaultSpeedKmh = defaultSpeedKmh;
        this.defaultWeather = defaultWeather;
        this.defaultTraffic = defaultTraffic;
    }

    public void enrichAssignmentWithAutoEta(AssignContainerToVesselResponse response) {
        if (!enabled || response == null) {
            if (response != null) {
                response.setEtaAutoTriggered(false);
            }
            return;
        }
        PredictEtaRequestDto req = new PredictEtaRequestDto();
        req.setDistance(defaultDistanceKm);
        req.setSpeed(defaultSpeedKmh);
        req.setWeather(defaultWeather);
        req.setTraffic(defaultTraffic);
        try {
            PredictEtaResponseDto prediction = etaPredictionService.predict(req);
            persistEtaSnapshot(response, prediction);
            response.setEtaAutoTriggered(true);
            response.setEtaPredictedHours(prediction.getEtaPredicted());
            response.setEtaConfidenceScore(prediction.getConfidenceScore());
            log.info(
                    "auto_eta_hook_success assignmentId={} vesselId={} eta_hours={}",
                    response.getAssignmentId(),
                    response.getVesselId(),
                    prediction.getEtaPredicted());
        } catch (Exception ex) {
            // Keep assignment flow successful even if ETA upstream is down.
            response.setEtaAutoTriggered(false);
            log.warn(
                    "auto_eta_hook_skipped assignmentId={} vesselId={} reason={}",
                    response.getAssignmentId(),
                    response.getVesselId(),
                    ex.getMessage());
        }
    }

    private void persistEtaSnapshot(AssignContainerToVesselResponse response, PredictEtaResponseDto prediction) {
        Instant now = Instant.now();
        if (response.getContainerId() != null) {
            containerRepository.findById(response.getContainerId()).ifPresent(container -> {
                if (!shouldOverwriteEta(container.getLastEtaSource(), container.getLastEtaPredictedAt(), now)) {
                    return;
                }
                container.setLastEtaPredictedHours(prediction.getEtaPredicted());
                container.setLastEtaConfidenceScore(prediction.getConfidenceScore());
                container.setLastEtaPredictedAt(now);
                container.setLastEtaSource(SOURCE_ASSIGNMENT_FALLBACK);
                containerRepository.save(container);
            });
        }
        if (response.getVesselId() != null) {
            vesselRepository.findById(response.getVesselId()).ifPresent(vessel -> {
                if (!shouldOverwriteEta(vessel.getLastEtaSource(), vessel.getLastEtaPredictedAt(), now)) {
                    return;
                }
                vessel.setLastEtaPredictedHours(prediction.getEtaPredicted());
                vessel.setLastEtaConfidenceScore(prediction.getConfidenceScore());
                vessel.setLastEtaPredictedAt(now);
                vessel.setLastEtaSource(SOURCE_ASSIGNMENT_FALLBACK);
                vesselRepository.save(vessel);
            });
        }
    }

    private boolean shouldOverwriteEta(String existingSource, Instant existingPredictedAt, Instant candidatePredictedAt) {
        if (SOURCE_SCHEDULE_TRIGGER.equalsIgnoreCase(existingSource)) {
            return false;
        }
        return existingPredictedAt == null || !existingPredictedAt.isAfter(candidatePredictedAt);
    }
}

