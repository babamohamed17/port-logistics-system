package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.MovementStatus;
import com.portlogistics.operations.domain.MovementType;
import org.springframework.data.jpa.repository.JpaRepository;

import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.util.List;

public interface MovementRepository extends JpaRepository<MovementEntity, Long> {

    List<MovementEntity> findByContainerIdOrderByPlannedAtAsc(Long containerId);

    List<MovementEntity> findByContainerIdOrderByCompletedAtAsc(Long containerId);

    List<MovementEntity> findByContainerIdOrderByCompletedAtDesc(Long containerId, Pageable pageable);

    List<MovementEntity> findByVesselIdAndMovementType(Long vesselId, MovementType type);

    List<MovementEntity> findByStatus(MovementStatus status);

    List<MovementEntity> findByCompletedAtBetween(Instant from, Instant to);
}
