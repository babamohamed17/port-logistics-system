-- =============================================================================
-- Seed data for port_logistics_operations (dashboard: KPIs, yard, containers, movements).
-- Run AFTER the stack is up. If using client table, run docker/create-client.sql first.
--   PowerShell: Get-Content docker/seed-data.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
--   Bash:       docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations < docker/seed-data.sql
-- =============================================================================

USE port_logistics_operations;

SET @now = NOW();

-- -----------------------------------------------------------------------------
-- 0. Clients (requires create-client.sql run first)
-- -----------------------------------------------------------------------------
INSERT INTO client (id, version, name, type, contact, status, created_at, last_modified_at) VALUES
(1, 0, 'MSC', 'SHIPPING_LINE', 'contact@msc.com', 'ACTIVE', @now, @now),
(2, 0, 'Maersk', 'SHIPPING_LINE', 'contact@maersk.com', 'ACTIVE', @now, @now),
(3, 0, 'Trans Logistics SARL', 'TRUCKING', '+33 1 23 45 67 89', 'ACTIVE', @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;

-- -----------------------------------------------------------------------------
-- 1. Location slots (yard positions) — more slots for a visible grid on Yard page
-- -----------------------------------------------------------------------------
INSERT INTO location_slot (id, slot_code, zone, stack, tier, `row`, status, created_at, last_modified_at) VALUES
(1,  'A-01-01-01', 'A', '01', 1, '01', 'OCCUPIED', @now, @now),
(2,  'A-01-01-02', 'A', '01', 1, '02', 'FREE', @now, @now),
(3,  'A-01-02-01', 'A', '02', 1, '01', 'FREE', @now, @now),
(4,  'A-01-02-02', 'A', '02', 1, '02', 'OCCUPIED', @now, @now),
(5,  'A-02-01-01', 'A', '02', 2, '01', 'FREE', @now, @now),
(6,  'B-01-01-01', 'B', '01', 1, '01', 'OCCUPIED', @now, @now),
(7,  'B-01-01-02', 'B', '01', 1, '02', 'FREE', @now, @now),
(8,  'B-01-02-01', 'B', '02', 1, '01', 'FREE', @now, @now),
(9,  'B-02-01-01', 'B', '02', 2, '01', 'BLOCKED', @now, @now),
(10, 'C-01-01-01', 'C', '01', 1, '01', 'FREE', @now, @now),
(11, 'C-01-01-02', 'C', '01', 1, '02', 'OCCUPIED', @now, @now),
(12, 'C-01-02-01', 'C', '02', 1, '01', 'FREE', @now, @now),
(13, 'C-02-01-01', 'C', '02', 2, '01', 'MAINTENANCE', @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;

-- -----------------------------------------------------------------------------
-- 2. Vessels (for Operations "Assign to vessel" and vessel load KPI)
-- -----------------------------------------------------------------------------
INSERT INTO vessel (id, version, vessel_name, imo_number, voyage_number, berth_id, eta, ata, etd, atd, status, created_at, last_modified_at) VALUES
(1, 0, 'MSC OSCAR',     '9706892', 'VOY-2024-001', 'BERTH-1', @now, @now, @now, NULL, 'BERTHED',  @now, @now),
(2, 0, 'EVER GIVEN',    '9811000', 'VOY-2024-002', 'BERTH-2', @now, @now, @now, NULL, 'ARRIVED',  @now, @now),
(3, 0, 'HMM OSLO',      '9876543', 'VOY-2024-003', 'BERTH-3', @now, @now, @now, NULL, 'EXPECTED', @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;

-- -----------------------------------------------------------------------------
-- 3. Containers + 4. Movements — disable FK checks for entire block (container and movement reference location_slot, container, vessel).
-- -----------------------------------------------------------------------------
SET FOREIGN_KEY_CHECKS = 0;

INSERT INTO container (id, version, container_number, size, type, status, current_location_slot_id, received_at, gated_out_at, created_at, last_modified_at) VALUES
(1,  0, 'MSCU1234567',  '40', 'DRY', 'IN_YARD', 1,  DATE_SUB(@now, INTERVAL 2 DAY),  NULL, @now, @now),
(2,  0, 'TEMU9876543',  '20', 'DRY', 'IN_YARD', 4,  DATE_SUB(@now, INTERVAL 1 DAY),  NULL, @now, @now),
(3,  0, 'HLAG1111111',  '40', 'DRY', 'GATED_OUT', NULL, DATE_SUB(@now, INTERVAL 5 DAY), DATE_SUB(@now, INTERVAL 1 DAY), @now, @now),
(4,  0, 'MAEU2222222',  '40', 'REEFER', 'IN_YARD', 6,  DATE_SUB(@now, INTERVAL 3 DAY), NULL, @now, @now),
(5,  0, 'CMAU3333333',  '20', 'DRY', 'IN_YARD', 11, DATE_SUB(@now, INTERVAL 1 DAY),  NULL, @now, @now),
(6,  0, 'OOLU4444444',  '40', 'DRY', 'IN_YARD', 2,  DATE_SUB(@now, INTERVAL 4 DAY),  NULL, @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;

UPDATE container SET client_id = 1 WHERE id IN (1);
UPDATE container SET client_id = 2 WHERE id IN (2, 4);
UPDATE container SET client_id = 3 WHERE id IN (5, 6);

-- Movements — GATE_IN/GATE_OUT, LOAD, RELOCATE (references container_id, from_slot_id, to_slot_id, vessel_id)
INSERT INTO movement (id, version, container_id, from_slot_id, to_slot_id, vessel_id, movement_type, status, planned_at, started_at, completed_at, created_at, last_modified_at) VALUES
(1,  0, 1, NULL, 1,  NULL, 'GATE_IN',  'COMPLETED', DATE_SUB(@now, INTERVAL 2 DAY), DATE_SUB(@now, INTERVAL 2 DAY), DATE_SUB(@now, INTERVAL 2 DAY), @now, @now),
(2,  0, 1, 1,    NULL, 1, 'LOAD',     'COMPLETED', DATE_SUB(@now, INTERVAL 1 DAY), DATE_SUB(@now, INTERVAL 1 DAY), DATE_SUB(@now, INTERVAL 1 DAY), @now, @now),
(3,  0, 2, NULL, 4,  NULL, 'GATE_IN',  'COMPLETED', DATE_SUB(@now, INTERVAL 1 DAY), DATE_SUB(@now, INTERVAL 1 DAY), DATE_SUB(@now, INTERVAL 1 DAY), @now, @now),
(4,  0, 3, NULL, NULL, NULL, 'GATE_IN',  'COMPLETED', DATE_SUB(@now, INTERVAL 5 DAY), DATE_SUB(@now, INTERVAL 5 DAY), DATE_SUB(@now, INTERVAL 5 DAY), @now, @now),
(5,  0, 3, NULL, NULL, NULL, 'GATE_OUT', 'COMPLETED', DATE_SUB(@now, INTERVAL 1 DAY), DATE_SUB(@now, INTERVAL 1 DAY), DATE_SUB(@now, INTERVAL 1 DAY), @now, @now),
(6,  0, 4, NULL, 6,  NULL, 'GATE_IN',  'COMPLETED', DATE_SUB(@now, INTERVAL 3 DAY), DATE_SUB(@now, INTERVAL 3 DAY), DATE_SUB(@now, INTERVAL 3 DAY), @now, @now),
(7,  0, 5, NULL, 2,  NULL, 'GATE_IN',  'COMPLETED', DATE_SUB(@now, INTERVAL 1 DAY), DATE_SUB(@now, INTERVAL 1 DAY), DATE_SUB(@now, INTERVAL 1 DAY), @now, @now),
(8,  0, 5, 2,    11, NULL, 'RELOCATE', 'COMPLETED', DATE_SUB(@now, INTERVAL 1 DAY), DATE_SUB(@now, INTERVAL 1 DAY), DATE_SUB(@now, INTERVAL 1 DAY), @now, @now),
(9,  0, 6, NULL, 3,  NULL, 'GATE_IN',  'COMPLETED', DATE_SUB(@now, INTERVAL 4 DAY), DATE_SUB(@now, INTERVAL 4 DAY), DATE_SUB(@now, INTERVAL 4 DAY), @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;

UPDATE container SET current_location_slot_id = 3 WHERE id = 6;
UPDATE location_slot SET status = 'OCCUPIED' WHERE id = 3;

INSERT INTO movement (id, version, container_id, from_slot_id, to_slot_id, vessel_id, movement_type, status, planned_at, started_at, completed_at, created_at, last_modified_at) VALUES
(10, 0, 1, NULL, 1, NULL, 'GATE_IN', 'COMPLETED', DATE_SUB(@now, INTERVAL 10 DAY), DATE_SUB(@now, INTERVAL 10 DAY), DATE_SUB(@now, INTERVAL 10 DAY), @now, @now),
(11, 0, 2, NULL, 4, NULL, 'GATE_IN', 'COMPLETED', DATE_SUB(@now, INTERVAL 8 DAY),  DATE_SUB(@now, INTERVAL 8 DAY),  DATE_SUB(@now, INTERVAL 8 DAY),  @now, @now),
(12, 0, 4, NULL, 6, NULL, 'GATE_IN', 'COMPLETED', DATE_SUB(@now, INTERVAL 7 DAY),  DATE_SUB(@now, INTERVAL 7 DAY),  DATE_SUB(@now, INTERVAL 7 DAY),  @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;

SET FOREIGN_KEY_CHECKS = 1;
