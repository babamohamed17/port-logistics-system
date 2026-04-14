package com.portlogistics.operations.application.dto;

import java.time.Instant;
import java.util.List;

public class ClientRequestDto {
    private Long id;
    private String requestType;
    private String status;
    private String containerNumber;
    private String reason;
    private Instant createdAt;
    private Instant updatedAt;
    private List<ClientRequestHistoryItemDto> history;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getRequestType() {
        return requestType;
    }

    public void setRequestType(String requestType) {
        this.requestType = requestType;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getContainerNumber() {
        return containerNumber;
    }

    public void setContainerNumber(String containerNumber) {
        this.containerNumber = containerNumber;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public List<ClientRequestHistoryItemDto> getHistory() {
        return history;
    }

    public void setHistory(List<ClientRequestHistoryItemDto> history) {
        this.history = history;
    }
}
