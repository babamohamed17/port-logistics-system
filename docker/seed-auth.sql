-- =============================================================================
-- Seed users and roles for port_logistics_auth (dashboard login).
-- Run AFTER the stack is up and auth-service has created app_user table.
--   PowerShell: Get-Content docker/seed-auth.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_auth
--   Bash:       docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_auth < docker/seed-auth.sql
--
-- Default password for all seeded users: password
-- =============================================================================

USE port_logistics_auth;

-- BCrypt hash for "password" (strength 10)
SET @pwd = '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG';

-- Ensure approved column exists (auth-service adds it via JPA; for manual runs set it)
INSERT INTO app_user (username, password_hash, role, approved, operations_client_id) VALUES
('admin',  @pwd, 'ADMIN',  1, NULL),
('agent1', @pwd, 'AGENT',  1, NULL),
('client1', @pwd, 'CLIENT', 1, 1)
ON DUPLICATE KEY UPDATE
password_hash = VALUES(password_hash),
role = VALUES(role),
approved = VALUES(approved),
operations_client_id = VALUES(operations_client_id);
