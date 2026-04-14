package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.MovementStatus;
import com.portlogistics.operations.domain.MovementType;
import jakarta.persistence.*;
import org.hibernate.annotations.NotFound;
import org.hibernate.annotations.NotFoundAction;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

/**
 * One physical move of a container. Primary source of operational traceability.
 * Records from/to (slot or logical vessel/gate), type, and timestamps.
 */
@Entity
@Table(name = "movement", indexes = {
    @Index(name = "idx_movement_container", columnList = "container_id"),
    @Index(name = "idx_movement_from_slot", columnList = "from_slot_id"),
    @Index(name = "idx_movement_to_slot", columnList = "to_slot_id"),
    @Index(name = "idx_movement_vessel", columnList = "vessel_id"),
    @Index(name = "idx_movement_status", columnList = "status"),
    @Index(name = "idx_movement_planned", columnList = "planned_at"),
    @Index(name = "idx_movement_completed", columnList = "completed_at")
})
public class MovementEntity extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    private Long version;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "container_id", nullable = false)
    private ContainerEntity container;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "from_slot_id")
    @NotFound(action = NotFoundAction.IGNORE)
    private LocationSlotEntity fromSlot; // null for DISCHARGE, GATE_IN

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "to_slot_id")
    @NotFound(action = NotFoundAction.IGNORE)
    private LocationSlotEntity toSlot; // null for LOAD, GATE_OUT

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vessel_id")
    private VesselEntity vessel; // for LOAD / DISCHARGE

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "movement_type", nullable = false, length = 20)
    private MovementType movementType;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MovementStatus status = MovementStatus.PLANNED;

    @Column(name = "planned_at")
    private Instant plannedAt;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "equipment_id", length = 32)
    private String equipmentId;

    @Column(name = "sequence_order")
    private Integer sequenceOrder;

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

    public ContainerEntity getContainer() {
        return container;
    }

    public void setContainer(ContainerEntity container) {
        this.container = container;
    }

    public LocationSlotEntity getFromSlot() {
        return fromSlot;
    }

    public void setFromSlot(LocationSlotEntity fromSlot) {
        this.fromSlot = fromSlot;
    }

    public LocationSlotEntity getToSlot() {
        return toSlot;
    }

    public void setToSlot(LocationSlotEntity toSlot) {
        this.toSlot = toSlot;
    }

    public VesselEntity getVessel() {
        return vessel;
    }

    public void setVessel(VesselEntity vessel) {
        this.vessel = vessel;
    }

    public MovementType getMovementType() {
        return movementType;
    }

    public void setMovementType(MovementType movementType) {
        this.movementType = movementType;
    }

    public MovementStatus getStatus() {
        return status;
    }

    public void setStatus(MovementStatus status) {
        this.status = status;
    }

    public Instant getPlannedAt() {
        return plannedAt;
    }

    public void setPlannedAt(Instant plannedAt) {
        this.plannedAt = plannedAt;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(Instant startedAt) {
        this.startedAt = startedAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(Instant completedAt) {
        this.completedAt = completedAt;
    }

    public String getEquipmentId() {
        return equipmentId;
    }

    public void setEquipmentId(String equipmentId) {
        this.equipmentId = equipmentId;
    }

    public Integer getSequenceOrder() {
        return sequenceOrder;
    }

    public void setSequenceOrder(Integer sequenceOrder) {
        this.sequenceOrder = sequenceOrder;
    }
}
