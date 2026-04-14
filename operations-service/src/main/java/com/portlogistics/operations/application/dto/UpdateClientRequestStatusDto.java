package com.portlogistics.operations.application.dto;

import com.portlogistics.operations.domain.ClientRequestStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class UpdateClientRequestStatusDto {
    @NotNull
    private ClientRequestStatus status;
    @Size(max = 1000)
    private String note;

    public ClientRequestStatus getStatus() {
        return status;
    }

    public void setStatus(ClientRequestStatus status) {
        this.status = status;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
