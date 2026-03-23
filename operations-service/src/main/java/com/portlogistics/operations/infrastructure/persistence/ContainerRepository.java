package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.ContainerStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ContainerRepository extends JpaRepository<ContainerEntity, Long> {

    Optional<ContainerEntity> findByContainerNumber(String containerNumber);
    Optional<ContainerEntity> findByContainerNumberAndClientId(String containerNumber, Long clientId);

    List<ContainerEntity> findByStatus(ContainerStatus status);

    List<ContainerEntity> findByCurrentLocationSlotId(Long slotId);

    List<ContainerEntity> findByClientId(Long clientId);
}
