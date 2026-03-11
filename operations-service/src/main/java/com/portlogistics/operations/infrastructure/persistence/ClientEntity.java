package com.portlogistics.operations.infrastructure.persistence;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Client (shipping line, trucking, B2B). Containers can be associated to a client.
 */
@Entity
@Table(name = "client", indexes = {
    @Index(name = "idx_client_name", columnList = "name"),
    @Index(name = "idx_client_status", columnList = "status")
})
public class ClientEntity extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    private Long version;

    @NotBlank
    @Column(nullable = false, length = 128)
    private String name;

    @NotBlank
    @Column(nullable = false, length = 32)
    private String type = "B2B"; // SHIPPING_LINE, TRUCKING, B2B

    @Size(max = 256)
    @Column(length = 256)
    private String contact;

    @NotBlank
    @Column(nullable = false, length = 20)
    private String status = "ACTIVE"; // ACTIVE, INACTIVE

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getContact() { return contact; }
    public void setContact(String contact) { this.contact = contact; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
