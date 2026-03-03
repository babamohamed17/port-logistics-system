package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.AssignmentStatus;
import com.portlogistics.operations.domain.AssignmentType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AssignmentRepository extends JpaRepository<AssignmentEntity, Long> {

    List<AssignmentEntity> findByContainerId(Long containerId);

    Optional<AssignmentEntity> findFirstByContainerIdAndVesselIdAndAssignmentTypeAndStatusInOrderByCreatedAtDesc(
            Long containerId, Long vesselId, AssignmentType type, List<AssignmentStatus> statuses);

    List<AssignmentEntity> findByVesselId(Long vesselId);

    List<AssignmentEntity> findByVesselIdAndStatus(Long vesselId, AssignmentStatus status);

    List<AssignmentEntity> findByStatusAndAssignmentType(AssignmentStatus status, AssignmentType type);
}
