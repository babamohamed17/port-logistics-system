package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.ContainerStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ContainerRepository extends JpaRepository<ContainerEntity, Long> {

    Optional<ContainerEntity> findByContainerNumber(String containerNumber);
    Optional<ContainerEntity> findByContainerNumberAndClientId(String containerNumber, Long clientId);

    List<ContainerEntity> findByStatus(ContainerStatus status);

    List<ContainerEntity> findByCurrentLocationSlotId(Long slotId);

    List<ContainerEntity> findByClientId(Long clientId);

    /**
     * LEFT JOIN FETCH so orphan {@code current_location_slot_id} (row deleted) yields null slot, not EntityNotFoundException.
     */
    @Query("SELECT c FROM ContainerEntity c LEFT JOIN FETCH c.currentLocationSlot WHERE c.receivedAt IS NOT NULL AND c.status <> :gatedOut")
    List<ContainerEntity> findAllWithCurrentSlotForOverdue(@Param("gatedOut") ContainerStatus gatedOut);
}
