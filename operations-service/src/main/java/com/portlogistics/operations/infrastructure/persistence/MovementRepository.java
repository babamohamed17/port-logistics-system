package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.MovementStatus;
import com.portlogistics.operations.domain.MovementType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface MovementRepository extends JpaRepository<MovementEntity, Long> {

    List<MovementEntity> findByContainerIdOrderByPlannedAtAsc(Long containerId);

    List<MovementEntity> findByContainerIdOrderByCompletedAtAsc(Long containerId);

    List<MovementEntity> findByContainerIdOrderByCompletedAtDesc(Long containerId, Pageable pageable);

    List<MovementEntity> findByVesselId(Long vesselId);

    List<MovementEntity> findByVesselIdAndMovementType(Long vesselId, MovementType type);

    List<MovementEntity> findByStatus(MovementStatus status);

    List<MovementEntity> findByCompletedAtBetween(Instant from, Instant to);

    @Query("SELECT m.id FROM MovementEntity m ORDER BY m.completedAt DESC")
    List<Long> findIdsAllByOrderByCompletedAtDesc(Pageable pageable);
    @Query("SELECT m.id FROM MovementEntity m JOIN m.container c WHERE c.client.id = :clientId ORDER BY m.completedAt DESC")
    List<Long> findIdsAllByClientIdOrderByCompletedAtDesc(@Param("clientId") Long clientId, Pageable pageable);

    @Query("SELECT COUNT(m) FROM MovementEntity m")
    long countAll();
    @Query("SELECT COUNT(m) FROM MovementEntity m JOIN m.container c WHERE c.client.id = :clientId")
    long countAllByClientId(@Param("clientId") Long clientId);

    @Query("SELECT m.id FROM MovementEntity m WHERE m.completedAt BETWEEN :from AND :to ORDER BY m.completedAt DESC")
    List<Long> findIdsByCompletedAtBetweenOrderByCompletedAtDesc(@Param("from") Instant from, @Param("to") Instant to, Pageable pageable);
    @Query("SELECT m.id FROM MovementEntity m JOIN m.container c WHERE c.client.id = :clientId AND m.completedAt BETWEEN :from AND :to ORDER BY m.completedAt DESC")
    List<Long> findIdsByClientIdAndCompletedAtBetweenOrderByCompletedAtDesc(@Param("clientId") Long clientId, @Param("from") Instant from, @Param("to") Instant to, Pageable pageable);

    @Query("SELECT COUNT(m) FROM MovementEntity m WHERE m.completedAt BETWEEN :from AND :to")
    long countByCompletedAtBetween(@Param("from") Instant from, @Param("to") Instant to);
    @Query("SELECT COUNT(m) FROM MovementEntity m JOIN m.container c WHERE c.client.id = :clientId AND m.completedAt BETWEEN :from AND :to")
    long countByClientIdAndCompletedAtBetween(@Param("clientId") Long clientId, @Param("from") Instant from, @Param("to") Instant to);

    @Query("SELECT m.id FROM MovementEntity m WHERE m.movementType = :type ORDER BY m.completedAt DESC")
    List<Long> findIdsByMovementTypeOrderByCompletedAtDesc(@Param("type") MovementType type, Pageable pageable);
    @Query("SELECT m.id FROM MovementEntity m JOIN m.container c WHERE c.client.id = :clientId AND m.movementType = :type ORDER BY m.completedAt DESC")
    List<Long> findIdsByClientIdAndMovementTypeOrderByCompletedAtDesc(@Param("clientId") Long clientId, @Param("type") MovementType type, Pageable pageable);

    @Query("SELECT COUNT(m) FROM MovementEntity m WHERE m.movementType = :type")
    long countByMovementType(@Param("type") MovementType type);
    @Query("SELECT COUNT(m) FROM MovementEntity m JOIN m.container c WHERE c.client.id = :clientId AND m.movementType = :type")
    long countByClientIdAndMovementType(@Param("clientId") Long clientId, @Param("type") MovementType type);

    @Query("SELECT m.id FROM MovementEntity m WHERE m.movementType = :type AND m.completedAt BETWEEN :from AND :to ORDER BY m.completedAt DESC")
    List<Long> findIdsByMovementTypeAndCompletedAtBetweenOrderByCompletedAtDesc(
            @Param("type") MovementType type, @Param("from") Instant from, @Param("to") Instant to, Pageable pageable);
    @Query("SELECT m.id FROM MovementEntity m JOIN m.container c WHERE c.client.id = :clientId AND m.movementType = :type AND m.completedAt BETWEEN :from AND :to ORDER BY m.completedAt DESC")
    List<Long> findIdsByClientIdAndMovementTypeAndCompletedAtBetweenOrderByCompletedAtDesc(
            @Param("clientId") Long clientId, @Param("type") MovementType type, @Param("from") Instant from, @Param("to") Instant to, Pageable pageable);

    @Query("SELECT COUNT(m) FROM MovementEntity m WHERE m.movementType = :type AND m.completedAt BETWEEN :from AND :to")
    long countByMovementTypeAndCompletedAtBetween(@Param("type") MovementType type, @Param("from") Instant from, @Param("to") Instant to);
    @Query("SELECT COUNT(m) FROM MovementEntity m JOIN m.container c WHERE c.client.id = :clientId AND m.movementType = :type AND m.completedAt BETWEEN :from AND :to")
    long countByClientIdAndMovementTypeAndCompletedAtBetween(@Param("clientId") Long clientId, @Param("type") MovementType type, @Param("from") Instant from, @Param("to") Instant to);

    @Query("SELECT m FROM MovementEntity m LEFT JOIN FETCH m.container LEFT JOIN FETCH m.fromSlot LEFT JOIN FETCH m.toSlot LEFT JOIN FETCH m.vessel WHERE m.id IN :ids ORDER BY m.completedAt DESC")
    List<MovementEntity> findAllByIdInOrderByCompletedAtDesc(@Param("ids") List<Long> ids);
}
