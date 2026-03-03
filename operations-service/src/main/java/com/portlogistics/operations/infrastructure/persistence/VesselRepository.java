package com.portlogistics.operations.infrastructure.persistence;

import com.portlogistics.operations.domain.VesselStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface VesselRepository extends JpaRepository<VesselEntity, Long> {

    List<VesselEntity> findByStatus(VesselStatus status);

    List<VesselEntity> findByImoNumberAndVoyageNumber(String imoNumber, String voyageNumber);

    List<VesselEntity> findByEtaBetween(Instant from, Instant to);
}
