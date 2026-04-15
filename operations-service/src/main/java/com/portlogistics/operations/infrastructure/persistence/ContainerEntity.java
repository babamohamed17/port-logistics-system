package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.ContainerStatus;
import jakarta.persistence.*;
import org.hibernate.annotations.NotFound;
import org.hibernate.annotations.NotFoundAction;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

/**
 * Physical container at the terminal. Lifecycle and position tracked for operational traceability.
 */
@Entity
@Table(name = "container", indexes = {
    @Index(name = "idx_container_number", unique = true, columnList = "container_number"),
    @Index(name = "idx_container_status", columnList = "status"),
    @Index(name = "idx_container_current_slot", columnList = "current_location_slot_id"),
    @Index(name = "idx_container_client", columnList = "client_id")
})
public class ContainerEntity extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    private Long version;

    @NotBlank
    @Column(name = "container_number", nullable = false, unique = true, length = 20)
    private String containerNumber;

    @NotBlank
    @Column(nullable = false, length = 8)
    private String size; // e.g. "20", "40"

    @NotBlank
    @Column(nullable = false, length = 16)
    private String type = "DRY"; // DRY, REEFER, etc.

    @Column(length = 64)
    private String owner;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "client_id")
    private ClientEntity client;

    @Column
    private Integer weightKg;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ContainerStatus status = ContainerStatus.RECEIVED;

    /**
     * Current yard position; null when on vessel or at gate.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "current_location_slot_id")
    @NotFound(action = NotFoundAction.IGNORE)
    private LocationSlotEntity currentLocationSlot;

    @Column(name = "received_at")
    private Instant receivedAt;

    @Column(name = "gated_out_at")
    private Instant gatedOutAt;

    @Column(name = "last_eta_predicted_hours")
    private Double lastEtaPredictedHours;

    @Column(name = "last_eta_confidence_score")
    private Double lastEtaConfidenceScore;

    @Column(name = "last_eta_predicted_at")
    private Instant lastEtaPredictedAt;

    @Column(name = "last_eta_source", length = 32)
    private String lastEtaSource;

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

    public String getContainerNumber() {
        return containerNumber;
    }

    public void setContainerNumber(String containerNumber) {
        this.containerNumber = containerNumber;
    }

    public String getSize() {
        return size;
    }

    public void setSize(String size) {
        this.size = size;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getOwner() {
        return owner;
    }

    public void setOwner(String owner) {
        this.owner = owner;
    }

    public ClientEntity getClient() {
        return client;
    }

    public void setClient(ClientEntity client) {
        this.client = client;
    }

    public Integer getWeightKg() {
        return weightKg;
    }

    public void setWeightKg(Integer weightKg) {
        this.weightKg = weightKg;
    }

    public ContainerStatus getStatus() {
        return status;
    }

    public void setStatus(ContainerStatus status) {
        this.status = status;
    }

    public LocationSlotEntity getCurrentLocationSlot() {
        return currentLocationSlot;
    }

    public void setCurrentLocationSlot(LocationSlotEntity currentLocationSlot) {
        this.currentLocationSlot = currentLocationSlot;
    }

    public Instant getReceivedAt() {
        return receivedAt;
    }

    public void setReceivedAt(Instant receivedAt) {
        this.receivedAt = receivedAt;
    }

    public Instant getGatedOutAt() {
        return gatedOutAt;
    }

    public void setGatedOutAt(Instant gatedOutAt) {
        this.gatedOutAt = gatedOutAt;
    }

    public Double getLastEtaPredictedHours() {
        return lastEtaPredictedHours;
    }

    public void setLastEtaPredictedHours(Double lastEtaPredictedHours) {
        this.lastEtaPredictedHours = lastEtaPredictedHours;
    }

    public Double getLastEtaConfidenceScore() {
        return lastEtaConfidenceScore;
    }

    public void setLastEtaConfidenceScore(Double lastEtaConfidenceScore) {
        this.lastEtaConfidenceScore = lastEtaConfidenceScore;
    }

    public Instant getLastEtaPredictedAt() {
        return lastEtaPredictedAt;
    }

    public void setLastEtaPredictedAt(Instant lastEtaPredictedAt) {
        this.lastEtaPredictedAt = lastEtaPredictedAt;
    }

    public String getLastEtaSource() {
        return lastEtaSource;
    }

    public void setLastEtaSource(String lastEtaSource) {
        this.lastEtaSource = lastEtaSource;
    }
}
