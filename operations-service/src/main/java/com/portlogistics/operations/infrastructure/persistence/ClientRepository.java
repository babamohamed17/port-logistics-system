package com.portlogistics.operations.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClientRepository extends JpaRepository<ClientEntity, Long> {

    List<ClientEntity> findAllByOrderByNameAsc();

    List<ClientEntity> findByStatusOrderByNameAsc(String status);
}
