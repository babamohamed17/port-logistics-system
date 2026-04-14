package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.AssignContainerToVesselResponse;
import com.portlogistics.operations.application.dto.PredictEtaResponseDto;
import com.portlogistics.operations.infrastructure.persistence.ContainerEntity;
import com.portlogistics.operations.infrastructure.persistence.ContainerRepository;
import com.portlogistics.operations.infrastructure.persistence.VesselEntity;
import com.portlogistics.operations.infrastructure.persistence.VesselRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AutoEtaHookServiceTest {

    @Test
    void enrichAssignmentWithAutoEta_setsEtaFieldsWhenEnabled() {
        EtaPredictionService etaPredictionService = mock(EtaPredictionService.class);
        ContainerRepository containerRepository = mock(ContainerRepository.class);
        VesselRepository vesselRepository = mock(VesselRepository.class);
        when(containerRepository.findById(101L)).thenReturn(Optional.of(new ContainerEntity()));
        when(vesselRepository.findById(202L)).thenReturn(Optional.of(new VesselEntity()));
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
}

