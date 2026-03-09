-- =============================================================================
-- Seed data for port_logistics_planning (dashboard: Vessel Schedule page).
-- Run AFTER the stack is up (tables created by planning-service).
--   PowerShell: Get-Content docker/seed-planning.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_planning
--   Bash:       docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_planning < docker/seed-planning.sql
-- =============================================================================

USE port_logistics_planning;

SET @now = NOW();

-- -----------------------------------------------------------------------------
-- 1. Vessel schedules (planned arrivals/departures, TEU capacity)
-- -----------------------------------------------------------------------------
INSERT INTO vessel_schedule (id, version, vessel_name, imo_number, voyage_number, planned_arrival, planned_departure, teu_capacity, berth_id, created_at, last_modified_at) VALUES
(1, 0, 'MSC OSCAR',  '9706892', 'VOY-2024-001', DATE_SUB(@now, INTERVAL 1 DAY), DATE_ADD(@now, INTERVAL 2 DAY), 500, 'BERTH-1', @now, @now),
(2, 0, 'EVER GIVEN', '9811000', 'VOY-2024-002', @now, DATE_ADD(@now, INTERVAL 3 DAY), 400, 'BERTH-2', @now, @now),
(3, 0, 'HMM OSLO',   '9876543', 'VOY-2024-003', DATE_ADD(@now, INTERVAL 2 DAY), DATE_ADD(@now, INTERVAL 5 DAY), 600, 'BERTH-3', @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;

-- -----------------------------------------------------------------------------
-- 2. Planned loads (containers assigned to vessel schedules — use container numbers from operations DB)
-- -----------------------------------------------------------------------------
INSERT INTO planned_load (id, vessel_schedule_id, container_number, teu, created_at, last_modified_at) VALUES
(1, 1, 'MSCU1234567', 2, @now, @now),
(2, 1, 'TEMU9876543', 1, @now, @now),
(3, 2, 'MAEU2222222', 2, @now, @now)
ON DUPLICATE KEY UPDATE last_modified_at = @now;
