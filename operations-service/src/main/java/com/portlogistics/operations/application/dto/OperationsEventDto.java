package com.portlogistics.operations.application.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;

/**
 * Server-Sent Event payload for real-time operation updates.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class OperationsEventDto {

    private String type;       // GATE_IN, GATE_OUT, MOVE, ASSIGN
    private String containerNumber;
    private Long containerId;
    private String movementType; // GATE_IN, GATE_OUT, LOAD, DISCHARGE, RELOCATE
    private String slotCode;
    private String fromSlotCode;
    private String toSlotCode;
    private String timestamp;

    public static OperationsEventDto gateIn(String containerNumber, Long containerId, String slotCode) {
        OperationsEventDto e = new OperationsEventDto();
        e.setType("GATE_IN");
        e.setContainerNumber(containerNumber);
        e.setContainerId(containerId);
        e.setSlotCode(slotCode);
        e.setMovementType("GATE_IN");
        e.setTimestamp(Instant.now().toString());
        return e;
    }

    public static OperationsEventDto gateOut(String containerNumber, Long containerId) {
        OperationsEventDto e = new OperationsEventDto();
        e.setType("GATE_OUT");
        e.setContainerNumber(containerNumber);
        e.setContainerId(containerId);
        e.setMovementType("GATE_OUT");
        e.setTimestamp(Instant.now().toString());
        return e;
    }

    public static OperationsEventDto move(String containerNumber, Long containerId, String movementType, String fromSlotCode, String toSlotCode) {
        OperationsEventDto e = new OperationsEventDto();
        e.setType("MOVE");
        e.setContainerNumber(containerNumber);
        e.setContainerId(containerId);
        e.setMovementType(movementType);
        e.setFromSlotCode(fromSlotCode);
        e.setToSlotCode(toSlotCode);
        e.setTimestamp(Instant.now().toString());
        return e;
    }

    public static OperationsEventDto assign(String containerNumber, Long containerId, String assignmentType) {
        OperationsEventDto e = new OperationsEventDto();
        e.setType("ASSIGN");
        e.setContainerNumber(containerNumber);
        e.setContainerId(containerId);
        e.setMovementType(assignmentType);
        e.setTimestamp(Instant.now().toString());
        return e;
    }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getContainerNumber() { return containerNumber; }
    public void setContainerNumber(String containerNumber) { this.containerNumber = containerNumber; }
    public Long getContainerId() { return containerId; }
    public void setContainerId(Long containerId) { this.containerId = containerId; }
    public String getMovementType() { return movementType; }
    public void setMovementType(String movementType) { this.movementType = movementType; }
    public String getSlotCode() { return slotCode; }
    public void setSlotCode(String slotCode) { this.slotCode = slotCode; }
    public String getFromSlotCode() { return fromSlotCode; }
    public void setFromSlotCode(String fromSlotCode) { this.fromSlotCode = fromSlotCode; }
    public String getToSlotCode() { return toSlotCode; }
    public void setToSlotCode(String toSlotCode) { this.toSlotCode = toSlotCode; }
    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }
}
