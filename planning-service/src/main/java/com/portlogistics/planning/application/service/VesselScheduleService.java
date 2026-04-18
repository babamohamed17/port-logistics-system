package com.portlogistics.planning.application.service;

import com.portlogistics.planning.application.dto.*;
import com.portlogistics.planning.domain.PlanningException;
import com.portlogistics.planning.infrastructure.persistence.PlannedLoadEntity;
import com.portlogistics.planning.infrastructure.persistence.PlannedLoadRepository;
import com.portlogistics.planning.infrastructure.persistence.VesselScheduleEntity;
import com.portlogistics.planning.infrastructure.persistence.VesselScheduleRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Vessel scheduling and load planning. Enforces capacity and computes load percentage.
 */
@Service
public class VesselScheduleService {

    private final VesselScheduleRepository vesselScheduleRepository;
    private final PlannedLoadRepository plannedLoadRepository;
    private final PlanningEtaPredictionService planningEtaPredictionService;
    @Value("${portlogistics.ai-eta.model-version:random-forest-v1}")
    private String etaModelVersion;

    public VesselScheduleService(VesselScheduleRepository vesselScheduleRepository,
                                 PlannedLoadRepository plannedLoadRepository,
                                 PlanningEtaPredictionService planningEtaPredictionService) {
        this.vesselScheduleRepository = vesselScheduleRepository;
        this.plannedLoadRepository = plannedLoadRepository;
        this.planningEtaPredictionService = planningEtaPredictionService;
    }

    @Transactional
    public VesselScheduleResponse createSchedule(VesselScheduleRequest request) {
        validateTimeline(request);
        ensureVoyageUniqueness(request.getImoNumber(), request.getVoyageNumber(), null);
        VesselScheduleEntity entity = new VesselScheduleEntity();
        mapRequestToEntity(request, entity);
        refreshScheduleEta(request, entity);
        entity = vesselScheduleRepository.save(entity);
        return toResponse(entity);
    }

    @Transactional(readOnly = true)
    public VesselScheduleResponse getSchedule(Long id) {
        VesselScheduleEntity entity = vesselScheduleRepository.findById(id)
                .orElseThrow(() -> new PlanningException("Vessel schedule not found: " + id));
        return toResponse(entity);
    }

    @Transactional(readOnly = true)
    public List<VesselScheduleResponse> listSchedules() {
        return vesselScheduleRepository.findAll().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public VesselScheduleResponse updateSchedule(Long id, VesselScheduleRequest request) {
        validateTimeline(request);
        ensureVoyageUniqueness(request.getImoNumber(), request.getVoyageNumber(), id);
        VesselScheduleEntity entity = vesselScheduleRepository.findById(id)
                .orElseThrow(() -> new PlanningException("Vessel schedule not found: " + id));
        ensureCapacityNotBelowAssigned(id, request.getTeuCapacity());
        mapRequestToEntity(request, entity);
        refreshScheduleEta(request, entity);
        entity = vesselScheduleRepository.save(entity);
        return toResponse(entity);
    }

    @Transactional
    public AssignContainerResponse assignContainer(Long vesselScheduleId, AssignContainerRequest request) {
        VesselScheduleEntity schedule = vesselScheduleRepository.findById(vesselScheduleId)
                .orElseThrow(() -> new PlanningException("Vessel schedule not found: " + vesselScheduleId));

        if (plannedLoadRepository.existsByVesselScheduleIdAndContainerNumber(vesselScheduleId, request.getContainerNumber())) {
            throw new PlanningException("Container " + request.getContainerNumber() + " is already assigned to this vessel");
        }

        int teu = resolveTeu(request);
        long currentTeu = plannedLoadRepository.sumTeuByVesselScheduleId(vesselScheduleId);
        int capacity = schedule.getTeuCapacity();

        if (currentTeu + teu > capacity) {
            throw new PlanningException(
                    "Assignment would exceed capacity: current " + currentTeu + " TEU + " + teu + " TEU > capacity " + capacity + " TEU");
        }

        PlannedLoadEntity load = new PlannedLoadEntity();
        load.setVesselSchedule(schedule);
        load.setContainerNumber(request.getContainerNumber().trim());
        load.setTeu(teu);
        load = plannedLoadRepository.save(load);

        long newTotal = currentTeu + teu;
        double loadPct = capacity > 0 ? (100.0 * newTotal / capacity) : 0.0;
        loadPct = Math.round(loadPct * 100.0) / 100.0;

        AssignContainerResponse response = new AssignContainerResponse();
        response.setPlannedLoadId(load.getId());
        response.setVesselScheduleId(vesselScheduleId);
        response.setContainerNumber(load.getContainerNumber());
        response.setTeu(teu);
        response.setTeuAssignedTotal(newTotal);
        response.setTeuCapacity(capacity);
        response.setLoadPercentage(loadPct);
        return response;
    }

    @Transactional
    public void unassignContainer(Long vesselScheduleId, String containerNumber) {
        PlannedLoadEntity load = plannedLoadRepository.findByVesselScheduleIdAndContainerNumber(vesselScheduleId, containerNumber)
                .orElseThrow(() -> new PlanningException("No planned load found for container " + containerNumber + " on vessel schedule " + vesselScheduleId));
        plannedLoadRepository.delete(load);
    }

    @Transactional
    public void deleteSchedule(Long id) {
        VesselScheduleEntity schedule = vesselScheduleRepository.findById(id)
                .orElseThrow(() -> new PlanningException("Vessel schedule not found: " + id));
        if (!plannedLoadRepository.findByVesselScheduleIdOrderByContainerNumber(id).isEmpty()) {
            throw new PlanningException("Cannot delete schedule with assigned containers. Unassign containers first.");
        }
        vesselScheduleRepository.delete(schedule);
    }

    private int resolveTeu(AssignContainerRequest request) {
        if (request.getTeu() != null && request.getTeu() > 0) {
            return request.getTeu();
        }
        if (request.getSize() != null && !request.getSize().isBlank()) {
            return "40".equals(request.getSize().trim()) ? 2 : 1;
        }
        throw new PlanningException("Provide teu or size (20/40) for container " + request.getContainerNumber());
    }

    private void mapRequestToEntity(VesselScheduleRequest request, VesselScheduleEntity entity) {
        entity.setVesselName(request.getVesselName());
        entity.setImoNumber(request.getImoNumber());
        entity.setVoyageNumber(request.getVoyageNumber());
        entity.setPlannedArrival(request.getPlannedArrival());
        entity.setPlannedDeparture(request.getPlannedDeparture());
        entity.setTeuCapacity(request.getTeuCapacity());
        entity.setBerthId(request.getBerthId());
        entity.setDistanceKm(request.getDistanceKm());
        entity.setSpeedKmh(request.getSpeedKmh());
        entity.setWeather(request.getWeather() != null ? request.getWeather().trim().toLowerCase() : null);
        entity.setTraffic(request.getTraffic() != null ? request.getTraffic().trim().toLowerCase() : null);
    }

    private void refreshScheduleEta(VesselScheduleRequest request, VesselScheduleEntity entity) {
        planningEtaPredictionService.predict(request).ifPresentOrElse(prediction -> {
            entity.setEtaPredictedHours(prediction.etaPredictedHours());
            entity.setEtaConfidenceScore(prediction.etaConfidenceScore());
            entity.setEtaPredictedAt(Instant.now());
            entity.setEtaSource("SCHEDULE_TRIGGER");
        }, () -> {
            // Fallback to deterministic schedule rules when AI ETA is temporarily unavailable.
            entity.setEtaPredictedHours(computeDeterministicEtaHours(request));
            entity.setEtaConfidenceScore(null);
            entity.setEtaPredictedAt(Instant.now());
            entity.setEtaSource("SCHEDULE_TRIGGER");
        });
    }

    private static double computeDeterministicEtaHours(VesselScheduleRequest request) {
        if (request.getDistanceKm() == null || request.getSpeedKmh() == null || request.getSpeedKmh() <= 0) {
            return 0.0;
        }
        double eta = request.getDistanceKm() / request.getSpeedKmh();
        String weather = request.getWeather() != null ? request.getWeather().trim().toLowerCase() : "";
        String traffic = request.getTraffic() != null ? request.getTraffic().trim().toLowerCase() : "";

        if ("windy".equals(weather)) eta *= 1.10;
        else if ("storm".equals(weather)) eta *= 1.30;

        if ("medium".equals(traffic)) eta *= 1.10;
        else if ("high".equals(traffic)) eta *= 1.20;

        return Math.round(eta * 100.0) / 100.0;
    }

    private void validateTimeline(VesselScheduleRequest request) {
        if (request.getPlannedArrival() != null
                && request.getPlannedDeparture() != null
                && !request.getPlannedArrival().isBefore(request.getPlannedDeparture())) {
            throw new PlanningException("plannedArrival must be before plannedDeparture");
        }
    }

    private void ensureVoyageUniqueness(String imoNumber, String voyageNumber, Long currentScheduleId) {
        List<VesselScheduleEntity> matches = vesselScheduleRepository.findByImoNumberAndVoyageNumber(imoNumber, voyageNumber);
        boolean conflict = matches.stream().anyMatch(entity -> currentScheduleId == null || !entity.getId().equals(currentScheduleId));
        if (conflict) {
            throw new PlanningException("A schedule already exists for IMO " + imoNumber + " and voyage " + voyageNumber);
        }
    }

    private void ensureCapacityNotBelowAssigned(Long scheduleId, Integer requestedCapacity) {
        long assignedTeu = plannedLoadRepository.sumTeuByVesselScheduleId(scheduleId);
        if (requestedCapacity != null && requestedCapacity < assignedTeu) {
            throw new PlanningException("teuCapacity cannot be lower than currently assigned TEU (" + assignedTeu + ")");
        }
    }

    private VesselScheduleResponse toResponse(VesselScheduleEntity entity) {
        long teuAssigned = plannedLoadRepository.sumTeuByVesselScheduleId(entity.getId());
        int capacity = entity.getTeuCapacity();
        double loadPct = capacity > 0 ? (100.0 * teuAssigned / capacity) : 0.0;
        loadPct = Math.round(loadPct * 100.0) / 100.0;

        List<VesselScheduleResponse.PlannedLoadItem> loads = plannedLoadRepository.findByVesselScheduleIdOrderByContainerNumber(entity.getId()).stream()
                .map(p -> {
                    VesselScheduleResponse.PlannedLoadItem item = new VesselScheduleResponse.PlannedLoadItem();
                    item.setId(p.getId());
                    item.setContainerNumber(p.getContainerNumber());
                    item.setTeu(p.getTeu());
                    return item;
                })
                .collect(Collectors.toList());

        VesselScheduleResponse response = new VesselScheduleResponse();
        response.setId(entity.getId());
        response.setVesselName(entity.getVesselName());
        response.setImoNumber(entity.getImoNumber());
        response.setVoyageNumber(entity.getVoyageNumber());
        response.setPlannedArrival(entity.getPlannedArrival());
        response.setPlannedDeparture(entity.getPlannedDeparture());
        response.setTeuCapacity(entity.getTeuCapacity());
        response.setBerthId(entity.getBerthId());
        response.setDistanceKm(entity.getDistanceKm());
        response.setSpeedKmh(entity.getSpeedKmh());
        response.setWeather(entity.getWeather());
        response.setTraffic(entity.getTraffic());
        response.setEtaPredictedHours(entity.getEtaPredictedHours());
        response.setEtaConfidenceScore(entity.getEtaConfidenceScore());
        response.setEtaPredictedAt(entity.getEtaPredictedAt());
        response.setEtaSource(entity.getEtaSource());
        response.setEtaModelVersion(etaModelVersion);
        response.setTeuAssigned(teuAssigned);
        response.setLoadPercentage(loadPct);
        response.setPlannedLoads(loads);
        return response;
    }
}
