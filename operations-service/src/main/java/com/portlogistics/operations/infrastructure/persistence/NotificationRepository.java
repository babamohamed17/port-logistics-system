package com.portlogistics.operations.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<NotificationEntity, Long> {
    @Query("""
        SELECT n FROM NotificationEntity n
        WHERE
            ((n.targetClientId IS NULL) AND (n.targetRole = 'ALL' OR n.targetRole = :role))
            OR
            (:clientId IS NOT NULL AND n.targetClientId = :clientId)
        ORDER BY n.eventAt DESC, n.createdAt DESC
        """)
    List<NotificationEntity> findForUser(@Param("role") String role, @Param("clientId") Long clientId);

    Optional<NotificationEntity> findFirstByTypeAndContainerNumberAndTargetRoleAndIsReadFalse(
            String type, String containerNumber, String targetRole);

    Optional<NotificationEntity> findFirstByTypeAndContainerNumberAndTargetClientIdAndIsReadFalse(
            String type, String containerNumber, Long targetClientId);
}
