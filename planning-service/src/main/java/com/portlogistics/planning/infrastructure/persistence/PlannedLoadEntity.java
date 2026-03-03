package com.portlogistics.planning.infrastructure.persistence;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * Planned assignment of a container (by number) to a vessel schedule with TEU for capacity checks.
 */
@Entity
@Table(name = "planned_load", indexes = {
    @Index(name = "idx_planned_load_vessel", columnList = "vessel_schedule_id"),
    @Index(name = "idx_planned_load_container", columnList = "container_number"),
    @Index(name = "uk_planned_load_vessel_container", unique = true, columnList = "vessel_schedule_id, container_number")
})
public class PlannedLoadEntity extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vessel_schedule_id", nullable = false)
    private VesselScheduleEntity vesselSchedule;

    @NotBlank
    @Column(name = "container_number", nullable = false, length = 20)
    private String containerNumber;

    /**
     * TEU for this container (1 for 20ft, 2 for 40ft). Used for capacity and load %.
     */
    @NotNull
    @Positive
    @Column(nullable = false)
    private Integer teu;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public VesselScheduleEntity getVesselSchedule() {
        return vesselSchedule;
    }

    public void setVesselSchedule(VesselScheduleEntity vesselSchedule) {
        this.vesselSchedule = vesselSchedule;
    }

    public String getContainerNumber() {
        return containerNumber;
    }

    public void setContainerNumber(String containerNumber) {
        this.containerNumber = containerNumber;
    }

    public Integer getTeu() {
        return teu;
    }

    public void setTeu(Integer teu) {
        this.teu = teu;
    }
}
