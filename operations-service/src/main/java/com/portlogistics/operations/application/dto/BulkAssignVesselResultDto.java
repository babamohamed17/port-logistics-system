package com.portlogistics.operations.application.dto;

import java.util.ArrayList;
import java.util.List;

public class BulkAssignVesselResultDto {
    private int requested;
    private int assigned;
    private int failed;
    private List<String> errors = new ArrayList<>();

    public int getRequested() { return requested; }
    public void setRequested(int requested) { this.requested = requested; }
    public int getAssigned() { return assigned; }
    public void setAssigned(int assigned) { this.assigned = assigned; }
    public int getFailed() { return failed; }
    public void setFailed(int failed) { this.failed = failed; }
    public List<String> getErrors() { return errors; }
    public void setErrors(List<String> errors) { this.errors = errors; }
}
