package com.portlogistics.operations.application.dto;

import com.portlogistics.operations.domain.ClientRequestType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class CreateClientRequestDto {
    @NotNull
    private ClientRequestType requestType;
    @Size(max = 20)
    private String containerNumber;
    @Size(max = 1000)
    private String reason;

    public ClientRequestType getRequestType() {
        return requestType;
    }

    public void setRequestType(ClientRequestType requestType) {
        this.requestType = requestType;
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
}
