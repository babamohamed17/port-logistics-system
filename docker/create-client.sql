-- Create client table and add client_id to container (for ddl-auto: validate).
-- Run once after operations-service has started (so container table exists).
--   PowerShell: Get-Content docker/create-client.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
--   Bash:       docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations < docker/create-client.sql
-- If you get a syntax error on DELIMITER when piping, run from inside the container instead:
--   docker cp docker/create-client.sql port-logistics-mysql:/tmp/ && docker exec port-logistics-mysql mysql -uroot -proot port_logistics_operations -e "source /tmp/create-client.sql"

USE port_logistics_operations;

CREATE TABLE IF NOT EXISTS client (
  id BIGINT NOT NULL AUTO_INCREMENT,
  version BIGINT NOT NULL DEFAULT 0,
  name VARCHAR(128) NOT NULL,
  type VARCHAR(32) NOT NULL DEFAULT 'B2B',
  contact VARCHAR(256) DEFAULT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME(6) NOT NULL,
  last_modified_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  INDEX idx_client_name (name),
  INDEX idx_client_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Add client_id and index only if missing (idempotent). Uses procedure so we avoid "IF NOT EXISTS" (not supported when piping from PowerShell).
DELIMITER $$
DROP PROCEDURE IF EXISTS add_client_id_to_container$$
CREATE PROCEDURE add_client_id_to_container()
BEGIN
  IF (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'container' AND COLUMN_NAME = 'client_id') = 0 THEN
    ALTER TABLE container ADD COLUMN client_id BIGINT DEFAULT NULL;
  END IF;
  IF (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'container' AND INDEX_NAME = 'idx_container_client') = 0 THEN
    ALTER TABLE container ADD INDEX idx_container_client (client_id);
  END IF;
END$$
DELIMITER ;
CALL add_client_id_to_container();
DROP PROCEDURE IF EXISTS add_client_id_to_container;
