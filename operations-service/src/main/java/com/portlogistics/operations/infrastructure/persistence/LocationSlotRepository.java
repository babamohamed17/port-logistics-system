package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.SlotStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface LocationSlotRepository extends JpaRepository<LocationSlotEntity, Long> {

    Optional<LocationSlotEntity> findBySlotCode(String slotCode);

    List<LocationSlotEntity> findByStatus(SlotStatus status);

    List<LocationSlotEntity> findByZone(String zone);

    @Query("SELECT s FROM LocationSlotEntity s WHERE s.status = :status AND s.zone = :zone")
    List<LocationSlotEntity> findByZoneAndStatus(String zone, SlotStatus status);

    @Query("SELECT DISTINCT s FROM LocationSlotEntity s LEFT JOIN FETCH s.currentContainer ORDER BY s.zone, s.stack, s.tier, s.row")
    List<LocationSlotEntity> findAllWithContainer();

    @Query("""
        SELECT DISTINCT s
        FROM LocationSlotEntity s
        JOIN FETCH s.currentContainer c
        WHERE c.client.id = :clientId
        ORDER BY s.zone, s.stack, s.tier, s.row
        """)
    List<LocationSlotEntity> findAllWithContainerByClientId(Long clientId);
}
