package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.SlotStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * Yard position for container stacking (simulation and planning).
 * At most one container per slot at a time; status reflects availability.
 */
@Entity
@Table(name = "location_slot", indexes = {
    @Index(name = "idx_location_slot_code", unique = true, columnList = "slot_code"),
    @Index(name = "idx_location_slot_zone", columnList = "zone"),
    @Index(name = "idx_location_slot_status", columnList = "status")
})
public class LocationSlotEntity extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(name = "slot_code", nullable = false, unique = true, length = 32)
    private String slotCode;

    @NotBlank
    @Column(nullable = false, length = 16)
    private String zone;

    @NotBlank
    @Column(nullable = false, length = 16)
    private String stack;

    @NotNull
    @Column(nullable = false)
    private Integer tier;

    @NotBlank
    @Column(name = "`row`", nullable = false, length = 16)
    private String row;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SlotStatus status = SlotStatus.FREE;

    /**
     * Current occupant; null when FREE. FK is on Container (currentLocationSlot); updated when a movement completes to/from this slot.
     */
    @OneToOne(mappedBy = "currentLocationSlot", fetch = FetchType.LAZY)
    private ContainerEntity currentContainer;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getSlotCode() {
        return slotCode;
    }

    public void setSlotCode(String slotCode) {
        this.slotCode = slotCode;
    }

    public String getZone() {
        return zone;
    }

    public void setZone(String zone) {
        this.zone = zone;
    }

    public String getStack() {
        return stack;
    }

    public void setStack(String stack) {
        this.stack = stack;
    }

    public Integer getTier() {
        return tier;
    }

    public void setTier(Integer tier) {
        this.tier = tier;
    }

    public String getRow() {
        return row;
    }

    public void setRow(String row) {
        this.row = row;
    }

    public SlotStatus getStatus() {
        return status;
    }

    public void setStatus(SlotStatus status) {
        this.status = status;
    }

    public ContainerEntity getCurrentContainer() {
        return currentContainer;
    }

    public void setCurrentContainer(ContainerEntity currentContainer) {
        this.currentContainer = currentContainer;
    }
}
