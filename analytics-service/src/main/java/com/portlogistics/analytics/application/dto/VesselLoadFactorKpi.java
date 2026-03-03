package com.portlogistics.analytics.application.dto;

/**
 * KPI: Vessel load factor (TEU loaded per vessel from completed LOAD movements).
 */
public record VesselLoadFactorKpi(
    long vesselId,
    String vesselName,
    String voyageNumber,
    long containersLoaded,
    long teuLoaded
) {}
