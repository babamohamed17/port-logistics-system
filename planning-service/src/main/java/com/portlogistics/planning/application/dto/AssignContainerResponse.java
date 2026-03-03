package com.portlogistics.planning.application.dto;

/**
 * Response after assigning a container: updated load percentage.
 */
public class AssignContainerResponse {

    private Long plannedLoadId;
    private Long vesselScheduleId;
    private String containerNumber;
    private int teu;
    private long teuAssignedTotal;
    private int teuCapacity;
    private double loadPercentage;

    public Long getPlannedLoadId() {
        return plannedLoadId;
    }

    public void setPlannedLoadId(Long plannedLoadId) {
        this.plannedLoadId = plannedLoadId;
    }

    public Long getVesselScheduleId() {
        return vesselScheduleId;
    }

    public void setVesselScheduleId(Long vesselScheduleId) {
        this.vesselScheduleId = vesselScheduleId;
    }

    public String getContainerNumber() {
        return containerNumber;
    }

    public void setContainerNumber(String containerNumber) {
        this.containerNumber = containerNumber;
    }

    public int getTeu() {
        return teu;
    }

    public void setTeu(int teu) {
        this.teu = teu;
    }

    public long getTeuAssignedTotal() {
        return teuAssignedTotal;
    }

    public void setTeuAssignedTotal(long teuAssignedTotal) {
        this.teuAssignedTotal = teuAssignedTotal;
    }

    public int getTeuCapacity() {
        return teuCapacity;
    }

    public void setTeuCapacity(int teuCapacity) {
        this.teuCapacity = teuCapacity;
    }

    public double getLoadPercentage() {
        return loadPercentage;
    }

    public void setLoadPercentage(double loadPercentage) {
        this.loadPercentage = loadPercentage;
    }
}
