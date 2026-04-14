package com.portlogistics.operations.infrastructure.persistence;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * NULLs FK columns that point at deleted {@link LocationSlotEntity} rows (MySQL allows orphan FKs when
 * slots are removed outside normal flows). Keeps the DB consistent with {@code @NotFound(IGNORE)} mappings.
 */
@Component
@Order(100)
@ConditionalOnProperty(name = "portlogistics.startup.repair-orphan-slot-fks", havingValue = "true", matchIfMissing = true)
public class OrphanSlotForeignKeyCleanupRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(OrphanSlotForeignKeyCleanupRunner.class);

    private final JdbcTemplate jdbcTemplate;

    public OrphanSlotForeignKeyCleanupRunner(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        int containers = jdbcTemplate.update("""
                UPDATE container c
                LEFT JOIN location_slot s ON c.current_location_slot_id = s.id
                SET c.current_location_slot_id = NULL
                WHERE c.current_location_slot_id IS NOT NULL AND s.id IS NULL
                """);
        int fromSlots = jdbcTemplate.update("""
                UPDATE movement m
                LEFT JOIN location_slot s ON m.from_slot_id = s.id
                SET m.from_slot_id = NULL
                WHERE m.from_slot_id IS NOT NULL AND s.id IS NULL
                """);
        int toSlots = jdbcTemplate.update("""
                UPDATE movement m
                LEFT JOIN location_slot s ON m.to_slot_id = s.id
                SET m.to_slot_id = NULL
                WHERE m.to_slot_id IS NOT NULL AND s.id IS NULL
                """);
        int total = containers + fromSlots + toSlots;
        if (total > 0) {
            log.warn(
                    "Repaired orphan location_slot foreign keys: container.current_location_slot_id={}, movement.from_slot_id={}, movement.to_slot_id={} (total row updates={})",
                    containers,
                    fromSlots,
                    toSlots,
                    total
            );
        }
    }
}
