package com.portlogistics.operations.application.dto;

/**
 * Client with container/TEU counts for dashboard stats.
 */
public class ClientStatsDto extends ClientResponse {

    private long containerCount;
    private long teuCount;

    public long getContainerCount() { return containerCount; }
    public void setContainerCount(long containerCount) { this.containerCount = containerCount; }
    public long getTeuCount() { return teuCount; }
    public void setTeuCount(long teuCount) { this.teuCount = teuCount; }
}
