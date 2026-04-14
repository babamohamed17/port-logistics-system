package com.portlogistics.auth.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Long> {

    Optional<UserEntity> findByUsername(String username);

    boolean existsByUsername(String username);

    @Query("""
        SELECT u FROM UserEntity u
        WHERE UPPER(u.role) = 'CLIENT'
          AND u.operationsClientId IS NULL
          AND (:q IS NULL OR :q = '' OR LOWER(u.username) LIKE LOWER(CONCAT('%', :q, '%')))
        """)
    Page<UserEntity> findClientMappingIssues(@Param("q") String query, Pageable pageable);
}
