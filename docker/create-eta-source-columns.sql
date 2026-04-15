-- Add last_eta_source columns to container and vessel (for ddl-auto: validate).
-- Run once after operations-service has started (so vessel/container tables exist).
--   PowerShell: Get-Content docker/create-eta-source-columns.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
--   Bash:       docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations < docker/create-eta-source-columns.sql
-- If you get a syntax error on DELIMITER when piping, run from inside the container instead:
--   docker cp docker/create-eta-source-columns.sql port-logistics-mysql:/tmp/ && docker exec port-logistics-mysql mysql -uroot -proot port_logistics_operations -e "source /tmp/create-eta-source-columns.sql"

USE port_logistics_operations;

DELIMITER $$
DROP PROCEDURE IF EXISTS add_eta_source_columns$$
CREATE PROCEDURE add_eta_source_columns()
BEGIN
  IF (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'container' AND COLUMN_NAME = 'last_eta_source') = 0 THEN
    ALTER TABLE container ADD COLUMN last_eta_source VARCHAR(32) DEFAULT NULL;
  END IF;

  IF (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'vessel' AND COLUMN_NAME = 'last_eta_source') = 0 THEN
    ALTER TABLE vessel ADD COLUMN last_eta_source VARCHAR(32) DEFAULT NULL;
  END IF;
END$$
DELIMITER ;

CALL add_eta_source_columns();
DROP PROCEDURE IF EXISTS add_eta_source_columns;
