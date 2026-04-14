package com.portlogistics.operations.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClientRequestStatusLogRepository extends JpaRepository<ClientRequestStatusLogEntity, Long> {
    List<ClientRequestStatusLogEntity> findByRequestIdOrderByChangedAtAsc(Long requestId);
}
