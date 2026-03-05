-- Seed data for port_logistics_operations (dashboard KPIs).
-- Run AFTER the stack is up (tables created by operations-service):
--   docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations < docker/seed-data.sql

USE port_logistics_operations;

SET @now = NOW();

-- 1. Location slots (yard positions)
INSERT INTO location_slot (id, slot_code, zone, stack, tier, `row`, status, created_at, last_modified_at) VALUES
(1, 'A-01-01-01', 'A', '01', 1, '01', 'OCCUPIED', @now, @now),
(2, 'A-01-01-02', 'A', '01', 1, '02', 'FREE', @now, @now),
(3, 'A-01-02-01', 'A', '02', 1, '01', 'FREE', @now, @now),
(4, 'B-01-01-01', 'B', '01', 1, '01', 'OCCUPIED', @now, @now),
(5, 'B-01-01-02', 'B', '01', 1, '02', 'FREE', @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;

-- 2. Vessels
INSERT INTO vessel (id, version, vessel_name, imo_number, voyage_number, berth_id, eta, ata, etd, atd, status, created_at, last_modified_at) VALUES
(1, 0, 'MSC OSCAR', '9706892', 'VOY-2024-001', 'BERTH-1', @now, @now, @now, NULL, 'BERTHED', @now, @now),
(2, 0, 'EVER GIVEN', '9811000', 'VOY-2024-002', 'BERTH-2', @now, @now, @now, NULL, 'ARRIVED', @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;

-- 3. Containers (some in yard, one gated out for dwell time KPI)
INSERT INTO container (id, version, container_number, size, type, status, current_location_slot_id, received_at, gated_out_at, created_at, last_modified_at) VALUES
(1, 0, 'MSCU1234567', '40', 'DRY', 'IN_YARD', 1, DATE_SUB(@now, INTERVAL 2 DAY), NULL, @now, @now),
(2, 0, 'TEMU9876543', '20', 'DRY', 'IN_YARD', 4, DATE_SUB(@now, INTERVAL 1 DAY), NULL, @now, @now),
(3, 0, 'HLAG1111111', '40', 'DRY', 'GATED_OUT', NULL, DATE_SUB(@now, INTERVAL 5 DAY), DATE_SUB(@now, INTERVAL 1 DAY), @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;

-- 4. Movements (GATE_IN / GATE_OUT for daily throughput, LOAD for vessel load factor)
INSERT INTO movement (id, version, container_id, from_slot_id, to_slot_id, vessel_id, movement_type, status, completed_at, created_at, last_modified_at) VALUES
(1, 0, 1, NULL, 1, NULL, 'GATE_IN', 'COMPLETED', DATE_SUB(@now, INTERVAL 2 DAY), @now, @now),
(2, 0, 2, NULL, 4, NULL, 'GATE_IN', 'COMPLETED', DATE_SUB(@now, INTERVAL 1 DAY), @now, @now),
(3, 0, 3, NULL, NULL, NULL, 'GATE_IN', 'COMPLETED', DATE_SUB(@now, INTERVAL 5 DAY), @now, @now),
(4, 0, 3, NULL, NULL, NULL, 'GATE_OUT', 'COMPLETED', DATE_SUB(@now, INTERVAL 1 DAY), @now, @now),
(5, 0, 1, 1, NULL, 1, 'LOAD', 'COMPLETED', DATE_SUB(@now, INTERVAL 1 DAY), @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;
