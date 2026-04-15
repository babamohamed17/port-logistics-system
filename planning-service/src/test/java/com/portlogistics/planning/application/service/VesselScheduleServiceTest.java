package com.portlogistics.planning.application.service;

import com.portlogistics.planning.application.dto.VesselScheduleRequest;
import com.portlogistics.planning.domain.PlanningException;
import com.portlogistics.planning.infrastructure.persistence.PlannedLoadRepository;
import com.portlogistics.planning.infrastructure.persistence.VesselScheduleEntity;
import com.portlogistics.planning.infrastructure.persistence.VesselScheduleRepository;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class VesselScheduleServiceTest {

    @Test
    void createSchedule_rejectsInvalidTimeline() {
        VesselScheduleRepository vesselScheduleRepository = mock(VesselScheduleRepository.class);
        PlannedLoadRepository plannedLoadRepository = mock(PlannedLoadRepository.class);
        PlanningEtaPredictionService etaPredictionService = mock(PlanningEtaPredictionService.class);
        when(etaPredictionService.predict(org.mockito.ArgumentMatchers.any())).thenReturn(Optional.empty());

        VesselScheduleService service = new VesselScheduleService(
                vesselScheduleRepository, plannedLoadRepository, etaPredictionService);

        VesselScheduleRequest request = validRequest();
        request.setPlannedArrival(Instant.parse("2026-04-15T12:00:00Z"));
        request.setPlannedDeparture(Instant.parse("2026-04-15T12:00:00Z"));

        assertThatThrownBy(() -> service.createSchedule(request))
                .isInstanceOf(PlanningException.class)
                .hasMessageContaining("plannedArrival must be before plannedDeparture");
    }

    @Test
    void createSchedule_rejectsDuplicateVoyagePerImo() {
        VesselScheduleRepository vesselScheduleRepository = mock(VesselScheduleRepository.class);
        PlannedLoadRepository plannedLoadRepository = mock(PlannedLoadRepository.class);
        PlanningEtaPredictionService etaPredictionService = mock(PlanningEtaPredictionService.class);
        when(etaPredictionService.predict(org.mockito.ArgumentMatchers.any())).thenReturn(Optional.empty());

        VesselScheduleEntity existing = new VesselScheduleEntity();
        existing.setId(10L);
        when(vesselScheduleRepository.findByImoNumberAndVoyageNumber("IMO-1", "VOY-1")).thenReturn(List.of(existing));

        VesselScheduleService service = new VesselScheduleService(
                vesselScheduleRepository, plannedLoadRepository, etaPredictionService);

        VesselScheduleRequest request = validRequest();

        assertThatThrownBy(() -> service.createSchedule(request))
                .isInstanceOf(PlanningException.class)
                .hasMessageContaining("already exists");
    }

    @Test
    void updateSchedule_rejectsCapacityLowerThanAssignedTeu() {
        VesselScheduleRepository vesselScheduleRepository = mock(VesselScheduleRepository.class);
        PlannedLoadRepository plannedLoadRepository = mock(PlannedLoadRepository.class);
        PlanningEtaPredictionService etaPredictionService = mock(PlanningEtaPredictionService.class);
        when(etaPredictionService.predict(org.mockito.ArgumentMatchers.any())).thenReturn(Optional.empty());

        VesselScheduleEntity existing = new VesselScheduleEntity();
        existing.setId(1L);
        existing.setImoNumber("IMO-1");
        existing.setVoyageNumber("VOY-1");
        when(vesselScheduleRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(vesselScheduleRepository.findByImoNumberAndVoyageNumber("IMO-1", "VOY-1")).thenReturn(List.of(existing));
        when(plannedLoadRepository.sumTeuByVesselScheduleId(1L)).thenReturn(120L);

        VesselScheduleService service = new VesselScheduleService(
                vesselScheduleRepository, plannedLoadRepository, etaPredictionService);

        VesselScheduleRequest request = validRequest();
        request.setTeuCapacity(100);

        assertThatThrownBy(() -> service.updateSchedule(1L, request))
                .isInstanceOf(PlanningException.class)
                .hasMessageContaining("cannot be lower");
    }

    private static VesselScheduleRequest validRequest() {
        VesselScheduleRequest request = new VesselScheduleRequest();
        request.setVesselName("MSC TEST");
        request.setImoNumber("IMO-1");
        request.setVoyageNumber("VOY-1");
        request.setPlannedArrival(Instant.parse("2026-04-15T10:00:00Z"));
        request.setPlannedDeparture(Instant.parse("2026-04-16T10:00:00Z"));
        request.setTeuCapacity(200);
        request.setBerthId("B1");
        request.setDistanceKm(1200.0);
        request.setSpeedKmh(30.0);
        request.setWeather("calm");
        request.setTraffic("medium");
        return request;
    }
}
