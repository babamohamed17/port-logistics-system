package com.portlogistics.operations.infrastructure.persistence;

import jakarta.persistence.*;

@Entity
@Table(name = "governance_policy")
public class GovernancePolicyEntity extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    private Long version;

    @Column(name = "max_dwell_threshold_hours", nullable = false)
    private Integer maxDwellThresholdHours = 168;

    @Column(name = "alert_threshold_percent", nullable = false)
    private Integer alertThresholdPercent = 85;

    @Column(name = "blocked_maintenance_limit", nullable = false)
    private Integer blockedMaintenanceLimit = 15;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getVersion() {
        return version;
    }

    public void setVersion(Long version) {
        this.version = version;
    }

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
}
