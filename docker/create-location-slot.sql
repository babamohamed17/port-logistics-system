USE port_logistics_operations;

CREATE TABLE IF NOT EXISTS location_slot (
  id bigint NOT NULL AUTO_INCREMENT,
  slot_code varchar(32) NOT NULL,
  zone varchar(16) NOT NULL,
  stack varchar(16) NOT NULL,
  tier int NOT NULL,
  `row` varchar(16) NOT NULL,
  status varchar(20) NOT NULL,
  created_at datetime(6) NOT NULL,
  last_modified_at datetime(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY idx_location_slot_code (slot_code),
  KEY idx_location_slot_zone (zone),
  KEY idx_location_slot_status (status)
);
