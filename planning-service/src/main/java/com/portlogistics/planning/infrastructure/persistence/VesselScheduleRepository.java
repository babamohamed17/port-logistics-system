package com.portlogistics.planning.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

public interface VesselScheduleRepository extends JpaRepository<VesselScheduleEntity, Long> {

    List<VesselScheduleEntity> findByPlannedArrivalBetweenOrderByPlannedArrivalAsc(Instant from, Instant to);

    List<VesselScheduleEntity> findByImoNumberAndVoyageNumber(String imoNumber, String voyageNumber);
}
