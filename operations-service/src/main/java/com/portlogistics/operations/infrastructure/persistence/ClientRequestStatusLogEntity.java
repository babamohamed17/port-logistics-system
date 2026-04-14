package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.ClientRequestStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

@Entity
@Table(name = "client_request_status_log", indexes = {
        @Index(name = "idx_client_request_status_log_request", columnList = "request_id"),
        @Index(name = "idx_client_request_status_log_changed_at", columnList = "changed_at")
})
public class ClientRequestStatusLogEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private ClientRequestEntity request;

    @Enumerated(EnumType.STRING)
    @Column(name = "from_status", length = 20)
    private ClientRequestStatus fromStatus;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "to_status", nullable = false, length = 20)
    private ClientRequestStatus toStatus;

    @Column(name = "changed_by", length = 64)
    private String changedBy;

    @Column(columnDefinition = "TEXT")
    private String note;

    @Column(name = "changed_at", nullable = false)
    private Instant changedAt;

    @PrePersist
    public void prePersist() {
        if (changedAt == null) {
            changedAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public ClientRequestEntity getRequest() {
        return request;
    }

    public void setRequest(ClientRequestEntity request) {
        this.request = request;
    }

    public ClientRequestStatus getFromStatus() {
        return fromStatus;
    }

    public void setFromStatus(ClientRequestStatus fromStatus) {
        this.fromStatus = fromStatus;
    }

    public ClientRequestStatus getToStatus() {
        return toStatus;
    }

    public void setToStatus(ClientRequestStatus toStatus) {
        this.toStatus = toStatus;
    }

    public String getChangedBy() {
        return changedBy;
    }

    public void setChangedBy(String changedBy) {
        this.changedBy = changedBy;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public Instant getChangedAt() {
        return changedAt;
    }

    public void setChangedAt(Instant changedAt) {
        this.changedAt = changedAt;
    }
}
