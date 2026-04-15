package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.AssignContainerToVesselResponse;
import com.portlogistics.operations.application.dto.PredictEtaResponseDto;
import com.portlogistics.operations.infrastructure.persistence.ContainerEntity;
import com.portlogistics.operations.infrastructure.persistence.ContainerRepository;
import com.portlogistics.operations.infrastructure.persistence.VesselEntity;
import com.portlogistics.operations.infrastructure.persistence.VesselRepository;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AutoEtaHookServiceTest {

    @Test
    void enrichAssignmentWithAutoEta_setsEtaFieldsWhenEnabled() {
        EtaPredictionService etaPredictionService = mock(EtaPredictionService.class);
        ContainerRepository containerRepository = mock(ContainerRepository.class);
        VesselRepository vesselRepository = mock(VesselRepository.class);
        ContainerEntity container = new ContainerEntity();
        container.setLastEtaSource("ASSIGNMENT_FALLBACK");
        container.setLastEtaPredictedAt(Instant.parse("2026-04-14T08:00:00Z"));
        VesselEntity vessel = new VesselEntity();
        vessel.setLastEtaSource("ASSIGNMENT_FALLBACK");
        vessel.setLastEtaPredictedAt(Instant.parse("2026-04-14T08:00:00Z"));
        when(containerRepository.findById(101L)).thenReturn(Optional.of(container));
        when(vesselRepository.findById(202L)).thenReturn(Optional.of(vessel));
        PredictEtaResponseDto prediction = new PredictEtaResponseDto();
        prediction.setEtaPredicted(43.33);
        prediction.setConfidenceScore(0.9053);
        when(etaPredictionService.predict(any())).thenReturn(prediction);

        AutoEtaHookService hook = new AutoEtaHookService(
                etaPredictionService,
                containerRepository,
                vesselRepository,
                true, 1200, 30, "calm", "medium");
        AssignContainerToVesselResponse response = new AssignContainerToVesselResponse();
        response.setAssignmentId(11L);
        response.setContainerId(101L);
        response.setVesselId(202L);

        hook.enrichAssignmentWithAutoEta(response);

        assertThat(response.getEtaAutoTriggered()).isTrue();
        assertThat(response.getEtaPredictedHours()).isEqualTo(43.33);
        assertThat(response.getEtaConfidenceScore()).isEqualTo(0.9053);
        assertThat(container.getLastEtaSource()).isEqualTo("ASSIGNMENT_FALLBACK");
        assertThat(vessel.getLastEtaSource()).isEqualTo("ASSIGNMENT_FALLBACK");
        verify(containerRepository).save(any(ContainerEntity.class));
        verify(vesselRepository).save(any(VesselEntity.class));
    }

    @Test
    void enrichAssignmentWithAutoEta_marksNotTriggeredWhenUpstreamFails() {
        EtaPredictionService etaPredictionService = mock(EtaPredictionService.class);
        ContainerRepository containerRepository = mock(ContainerRepository.class);
        VesselRepository vesselRepository = mock(VesselRepository.class);
        doThrow(new RuntimeException("upstream unavailable")).when(etaPredictionService).predict(any());

        AutoEtaHookService hook = new AutoEtaHookService(
                etaPredictionService,
                containerRepository,
                vesselRepository,
                true, 1200, 30, "calm", "medium");
        AssignContainerToVesselResponse response = new AssignContainerToVesselResponse();
        response.setAssignmentId(11L);
        response.setVesselId(22L);

        hook.enrichAssignmentWithAutoEta(response);

        assertThat(response.getEtaAutoTriggered()).isFalse();
        assertThat(response.getEtaPredictedHours()).isNull();
        assertThat(response.getEtaConfidenceScore()).isNull();
    }

    @Test
    void enrichAssignmentWithAutoEta_doesNotOverwriteScheduleTriggeredSnapshot() {
        EtaPredictionService etaPredictionService = mock(EtaPredictionService.class);
        ContainerRepository containerRepository = mock(ContainerRepository.class);
        VesselRepository vesselRepository = mock(VesselRepository.class);

        ContainerEntity container = new ContainerEntity();
        container.setLastEtaSource("SCHEDULE_TRIGGER");
        container.setLastEtaPredictedAt(Instant.parse("2026-04-14T10:15:30Z"));
        container.setLastEtaPredictedHours(38.2);

        VesselEntity vessel = new VesselEntity();
        vessel.setLastEtaSource("SCHEDULE_TRIGGER");
        vessel.setLastEtaPredictedAt(Instant.parse("2026-04-14T10:15:30Z"));
        vessel.setLastEtaPredictedHours(38.2);

        when(containerRepository.findById(101L)).thenReturn(Optional.of(container));
        when(vesselRepository.findById(202L)).thenReturn(Optional.of(vessel));

        PredictEtaResponseDto prediction = new PredictEtaResponseDto();
        prediction.setEtaPredicted(41.0);
        prediction.setConfidenceScore(0.77);
        when(etaPredictionService.predict(any())).thenReturn(prediction);

        AutoEtaHookService hook = new AutoEtaHookService(
                etaPredictionService,
                containerRepository,
                vesselRepository,
                true, 1200, 30, "calm", "medium");
        AssignContainerToVesselResponse response = new AssignContainerToVesselResponse();
        response.setContainerId(101L);
        response.setVesselId(202L);

        hook.enrichAssignmentWithAutoEta(response);

        verify(containerRepository, never()).save(any(ContainerEntity.class));
        verify(vesselRepository, never()).save(any(VesselEntity.class));
    }

    @Test
    void enrichAssignmentWithAutoEta_doesNotOverwriteNewerFallbackSnapshot() {
        EtaPredictionService etaPredictionService = mock(EtaPredictionService.class);
        ContainerRepository containerRepository = mock(ContainerRepository.class);
        VesselRepository vesselRepository = mock(VesselRepository.class);

        Instant newerSnapshot = Instant.now().plusSeconds(60);
        ContainerEntity container = new ContainerEntity();
        container.setLastEtaSource("ASSIGNMENT_FALLBACK");
        container.setLastEtaPredictedAt(newerSnapshot);

        VesselEntity vessel = new VesselEntity();
        vessel.setLastEtaSource("ASSIGNMENT_FALLBACK");
        vessel.setLastEtaPredictedAt(newerSnapshot);

        when(containerRepository.findById(101L)).thenReturn(Optional.of(container));
        when(vesselRepository.findById(202L)).thenReturn(Optional.of(vessel));

        PredictEtaResponseDto prediction = new PredictEtaResponseDto();
        prediction.setEtaPredicted(39.5);
        prediction.setConfidenceScore(0.82);
        when(etaPredictionService.predict(any())).thenReturn(prediction);

        AutoEtaHookService hook = new AutoEtaHookService(
                etaPredictionService,
                containerRepository,
                vesselRepository,
                true, 1200, 30, "calm", "medium");
        AssignContainerToVesselResponse response = new AssignContainerToVesselResponse();
        response.setContainerId(101L);
        response.setVesselId(202L);

        hook.enrichAssignmentWithAutoEta(response);

        verify(containerRepository, never()).save(any(ContainerEntity.class));
        verify(vesselRepository, never()).save(any(VesselEntity.class));
    }
}

