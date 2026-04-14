package com.portlogistics.operations.application.dto;

import java.time.Instant;

public class GovernancePolicyDto {
    private Integer maxDwellThresholdHours;
    private Integer alertThresholdPercent;
    private Integer blockedMaintenanceLimit;
    private Instant updatedAt;

    public Integer getMaxDwellThresholdHours() {
        return maxDwellThresholdHours;
    }

    public void setMaxDwellThresholdHours(Integer maxDwellThresholdHours) {
        this.maxDwellThresholdHours = maxDwellThresholdHours;
    }

    public Integer getAlertThresholdPercent() {
        return alertThresholdPercent;
    }

    public void setAlertThresholdPercent(Integer alertThresholdPercent) {
        this.alertThresholdPercent = alertThresholdPercent;
    }

    public Integer getBlockedMaintenanceLimit() {
        return blockedMaintenanceLimit;
    }

    public void setBlockedMaintenanceLimit(Integer blockedMaintenanceLimit) {
        this.blockedMaintenanceLimit = blockedMaintenanceLimit;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
