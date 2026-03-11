package com.portlogistics.operations.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ClientRequest {

    @NotBlank(message = "name is required")
    @Size(max = 128)
    private String name;

    @NotBlank(message = "type is required")
    @Size(max = 32)
    private String type = "B2B";

    @Size(max = 256)
    private String contact;

    @NotBlank
    @Size(max = 20)
    private String status = "ACTIVE";

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getContact() { return contact; }
    public void setContact(String contact) { this.contact = contact; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
