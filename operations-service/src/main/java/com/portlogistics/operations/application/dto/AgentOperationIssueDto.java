package com.portlogistics.operations.application.dto;

public class AgentOperationIssueDto {
    private String type;
    private String severity;
    private String containerNumber;
    private String reference;
    private String details;
    private String suggestedAction;

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }
    public String getContainerNumber() { return containerNumber; }
    public void setContainerNumber(String containerNumber) { this.containerNumber = containerNumber; }
    public String getReference() { return reference; }
    public void setReference(String reference) { this.reference = reference; }
    public String getDetails() { return details; }
    public void setDetails(String details) { this.details = details; }
    public String getSuggestedAction() { return suggestedAction; }
    public void setSuggestedAction(String suggestedAction) { this.suggestedAction = suggestedAction; }
}
