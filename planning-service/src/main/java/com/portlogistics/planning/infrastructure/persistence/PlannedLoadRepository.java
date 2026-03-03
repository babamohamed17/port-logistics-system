package com.portlogistics.planning.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface PlannedLoadRepository extends JpaRepository<PlannedLoadEntity, Long> {

    List<PlannedLoadEntity> findByVesselScheduleIdOrderByContainerNumber(Long vesselScheduleId);

    Optional<PlannedLoadEntity> findByVesselScheduleIdAndContainerNumber(Long vesselScheduleId, String containerNumber);

    boolean existsByVesselScheduleIdAndContainerNumber(Long vesselScheduleId, String containerNumber);

    @Query("SELECT COALESCE(SUM(p.teu), 0) FROM PlannedLoadEntity p WHERE p.vesselSchedule.id = :vesselScheduleId")
    long sumTeuByVesselScheduleId(Long vesselScheduleId);
}
