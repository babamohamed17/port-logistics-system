package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.GovernancePolicyDto;
import com.portlogistics.operations.infrastructure.persistence.GovernancePolicyEntity;
import com.portlogistics.operations.infrastructure.persistence.GovernancePolicyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GovernancePolicyService {

    private final GovernancePolicyRepository governancePolicyRepository;

    public GovernancePolicyService(GovernancePolicyRepository governancePolicyRepository) {
        this.governancePolicyRepository = governancePolicyRepository;
    }

    @Transactional
    public GovernancePolicyDto getPolicy() {
        GovernancePolicyEntity entity = getOrCreate();
        return toDto(entity);
    }

    @Transactional
    public GovernancePolicyDto updatePolicy(GovernancePolicyDto request) {
        GovernancePolicyEntity entity = getOrCreate();
        int maxDwell = clamp(request.getMaxDwellThresholdHours(), 24, 24 * 30, 168);
        int alertThreshold = clamp(request.getAlertThresholdPercent(), 1, 100, 85);
        int blockedLimit = clamp(request.getBlockedMaintenanceLimit(), 0, 10_000, 15);
        entity.setMaxDwellThresholdHours(maxDwell);
        entity.setAlertThresholdPercent(alertThreshold);
        entity.setBlockedMaintenanceLimit(blockedLimit);
        GovernancePolicyEntity saved = governancePolicyRepository.save(entity);
        return toDto(saved);
    }

    private GovernancePolicyEntity getOrCreate() {
        return governancePolicyRepository.findAll().stream().findFirst().orElseGet(() -> {
            GovernancePolicyEntity entity = new GovernancePolicyEntity();
            entity.setMaxDwellThresholdHours(168);
            entity.setAlertThresholdPercent(85);
            entity.setBlockedMaintenanceLimit(15);
            return governancePolicyRepository.save(entity);
        });
    }

    private static int clamp(Integer value, int min, int max, int fallback) {
        if (value == null) return fallback;
        if (value < min) return min;
        if (value > max) return max;
        return value;
    }

    private static GovernancePolicyDto toDto(GovernancePolicyEntity entity) {
        GovernancePolicyDto dto = new GovernancePolicyDto();
        dto.setMaxDwellThresholdHours(entity.getMaxDwellThresholdHours());
        dto.setAlertThresholdPercent(entity.getAlertThresholdPercent());
        dto.setBlockedMaintenanceLimit(entity.getBlockedMaintenanceLimit());
        dto.setUpdatedAt(entity.getLastModifiedAt());
        return dto;
    }
}
