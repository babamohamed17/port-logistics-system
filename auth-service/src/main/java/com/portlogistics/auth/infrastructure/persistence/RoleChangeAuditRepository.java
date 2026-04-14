package com.portlogistics.auth.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoleChangeAuditRepository extends JpaRepository<RoleChangeAuditEntity, Long> {
    @Query("""
        SELECT a FROM RoleChangeAuditEntity a
        WHERE (:q IS NULL OR :q = '' OR
               LOWER(a.targetUsername) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(a.changedBy) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(COALESCE(a.fromRole, '')) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(a.toRole) LIKE LOWER(CONCAT('%', :q, '%')))
        """)
    Page<RoleChangeAuditEntity> search(@Param("q") String query, Pageable pageable);
}
