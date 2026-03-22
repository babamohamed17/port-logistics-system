# Port Logistics — Databases, Tables & Relations

This document describes **all databases**, **tables**, and **relationships** used by the Port Logistics backend. It is intended for anyone who needs to understand the data model or write queries.

---

## 1. Overview

The system uses **three MySQL databases**:

| Database | Used by | Purpose |
|----------|---------|---------|
| **port_logistics_auth** | auth-service | User accounts (login, roles, approval) |
| **port_logistics_operations** | operations-service, analytics-service | Core operational data: clients, containers, yard slots, vessels, movements, assignments |
| **port_logistics_planning** | planning-service | Vessel schedules and planned container loads (for load planning) |

- **operations-service** reads and writes `port_logistics_operations`.
- **analytics-service** only **reads** `port_logistics_operations` (no own DB; uses JdbcTemplate for KPIs and reports).

---

## 2. Database: port_logistics_auth

### Table: `app_user`

Stores **user accounts** for dashboard login. Used by auth-service (login, register, admin user management).

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | BIGINT | No (PK, auto) | Primary key |
| username | VARCHAR(64) | No | Login name (unique) |
| password_hash | VARCHAR(255) | No | BCrypt hash of password |
| role | VARCHAR(32) | Yes | ADMIN, AGENT, or CLIENT |
| approved | TINYINT(1) | No, default 1 | 1 = can log in; 0 = pending admin approval |

**Indexes:** unique on `username`.

**Relations:** None (standalone table).

---

## 3. Database: port_logistics_operations

This database holds **clients**, **containers**, **yard slots (location_slot)**, **vessels**, **movements**, and **assignments**. All tables except `app_user` that need audit fields have `created_at` and `last_modified_at` (from the shared `AuditableEntity` base).

### Table: `client`

**Clients** (shipping lines, trucking companies, B2B). Containers can be linked to a client.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | BIGINT | No (PK, auto) | Primary key |
| version | BIGINT | Yes | Optimistic lock |
| name | VARCHAR(128) | No | Client name |
| type | VARCHAR(32) | No | e.g. SHIPPING_LINE, TRUCKING, B2B |
| contact | VARCHAR(256) | Yes | Email or phone |
| status | VARCHAR(20) | No | ACTIVE, INACTIVE |
| created_at | DATETIME(6) | No | Creation time |
| last_modified_at | DATETIME(6) | No | Last update time |

**Relations:**  
- **container** → client: many-to-one (`container.client_id` → `client.id`). A container can optionally belong to one client.

---

### Table: `location_slot`

**Yard slots**: physical positions in the terminal where a container can be stacked. At most one container per slot; status indicates FREE, OCCUPIED, BLOCKED, or MAINTENANCE.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | BIGINT | No (PK, auto) | Primary key |
| slot_code | VARCHAR(32) | No | Unique code (e.g. A-01-02-03) |
| zone | VARCHAR(16) | No | Zone identifier |
| stack | VARCHAR(16) | No | Stack identifier |
| tier | INT | No | Tier level |
| row | VARCHAR(16) | No | Row identifier |
| status | VARCHAR(20) | No | FREE, OCCUPIED, BLOCKED, MAINTENANCE |
| created_at | DATETIME(6) | No | Creation time |
| last_modified_at | DATETIME(6) | No | Last update time |

**Relations:**  
- **container** → location_slot: many-to-one (`container.current_location_slot_id` → `location_slot.id`). The slot where the container currently sits (null when on vessel or at gate).  
- **movement** → location_slot: from_slot_id and to_slot_id reference `location_slot.id` (nullable depending on movement type).

---

### Table: `vessel`

**Vessels (ships)** in the operations domain: one row per vessel call (visit). Used for assign-container-to-vessel and move-container (LOAD/DISCHARGE).

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | BIGINT | No (PK, auto) | Primary key |
| version | BIGINT | Yes | Optimistic lock |
| vessel_name | VARCHAR(128) | No | Ship name |
| imo_number | VARCHAR(20) | No | IMO number |
| voyage_number | VARCHAR(32) | No | Voyage identifier |
| berth_id | VARCHAR(32) | Yes | Berth |
| eta | DATETIME(6) | Yes | Estimated time of arrival |
| ata | DATETIME(6) | Yes | Actual time of arrival |
| etd | DATETIME(6) | Yes | Estimated time of departure |
| atd | DATETIME(6) | Yes | Actual time of departure |
| status | VARCHAR(32) | No | e.g. EXPECTED, ARRIVED, BERTHED, DEPARTED |
| created_at | DATETIME(6) | No | Creation time |
| last_modified_at | DATETIME(6) | No | Last update time |

**Relations:**  
- **movement** → vessel: many-to-one (`movement.vessel_id` → `vessel.id`) for LOAD/DISCHARGE.  
- **assignment** → vessel: many-to-one (`assignment.vessel_id` → `vessel.id`). An assignment links a container to a vessel (or to delivery if vessel_id is null).

---

### Table: `container`

**Containers** at the terminal. Tracks identity, size, type, status, current yard position, and optional client. Lifecycle: RECEIVED → IN_YARD → ASSIGNED → LOADED/DISCHARGED → GATED_OUT.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | BIGINT | No (PK, auto) | Primary key |
| version | BIGINT | Yes | Optimistic lock |
| container_number | VARCHAR(20) | No | Unique container number |
| size | VARCHAR(8) | No | e.g. "20", "40" (feet) |
| type | VARCHAR(16) | No | e.g. DRY, REEFER |
| owner | VARCHAR(64) | Yes | Free text owner |
| client_id | BIGINT | Yes | FK → client.id |
| weight_kg | INT | Yes | Optional weight |
| status | VARCHAR(20) | No | RECEIVED, IN_YARD, ASSIGNED, LOADED, DISCHARGED, GATED_OUT, etc. |
| current_location_slot_id | BIGINT | Yes | FK → location_slot.id (null when on vessel or gated out) |
| received_at | DATETIME(6) | Yes | When container entered terminal |
| gated_out_at | DATETIME(6) | Yes | When container left terminal |
| created_at | DATETIME(6) | No | Creation time |
| last_modified_at | DATETIME(6) | No | Last update time |

**Relations:**  
- **container** → **client**: many-to-one (`client_id` → `client.id`).  
- **container** → **location_slot**: many-to-one (`current_location_slot_id` → `location_slot.id`).  
- **movement** → container: many-to-one; each movement has one container.  
- **assignment** → container: many-to-one; each assignment has one container.

---

### Table: `movement`

**One physical move** of a container. Main source of traceability. Types: GATE_IN, GATE_OUT, RELOCATE (yard→yard), LOAD (yard→vessel), DISCHARGE (vessel→yard).

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | BIGINT | No (PK, auto) | Primary key |
| version | BIGINT | Yes | Optimistic lock |
| container_id | BIGINT | No | FK → container.id |
| from_slot_id | BIGINT | Yes | FK → location_slot.id (null for GATE_IN, DISCHARGE from vessel) |
| to_slot_id | BIGINT | Yes | FK → location_slot.id (null for GATE_OUT, LOAD to vessel) |
| vessel_id | BIGINT | Yes | FK → vessel.id (for LOAD/DISCHARGE) |
| movement_type | VARCHAR(20) | No | GATE_IN, GATE_OUT, RELOCATE, LOAD, DISCHARGE |
| status | VARCHAR(20) | No | PLANNED, IN_PROGRESS, COMPLETED, CANCELLED |
| planned_at | DATETIME(6) | Yes | Planned time |
| started_at | DATETIME(6) | Yes | Start time |
| completed_at | DATETIME(6) | Yes | Completion time |
| equipment_id | VARCHAR(32) | Yes | Optional equipment |
| sequence_order | INT | Yes | Optional order |
| created_at | DATETIME(6) | No | Creation time |
| last_modified_at | DATETIME(6) | No | Last update time |

**Relations:**  
- **movement** → **container**: many-to-one (`container_id` → `container.id`).  
- **movement** → **location_slot**: from_slot_id, to_slot_id → `location_slot.id`.  
- **movement** → **vessel**: vessel_id → `vessel.id`.

---

### Table: `assignment`

**Operational commitment**: a container assigned to a vessel (load/discharge) or to delivery. Tracks lifecycle (PENDING → CONFIRMED → IN_PROGRESS → COMPLETED/CANCELLED).

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | BIGINT | No (PK, auto) | Primary key |
| version | BIGINT | Yes | Optimistic lock |
| container_id | BIGINT | No | FK → container.id |
| vessel_id | BIGINT | Yes | FK → vessel.id (null for delivery) |
| assignment_type | VARCHAR(20) | No | LOAD, DISCHARGE, DELIVERY |
| status | VARCHAR(20) | No | PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED |
| planned_at | DATETIME(6) | Yes | Planned time |
| completed_at | DATETIME(6) | Yes | Completion time |
| priority | INT | Yes | Optional priority |
| created_at | DATETIME(6) | No | Creation time |
| last_modified_at | DATETIME(6) | No | Last update time |

**Relations:**  
- **assignment** → **container**: many-to-one (`container_id` → `container.id`).  
- **assignment** → **vessel**: many-to-one (`vessel_id` → `vessel.id`).

---

## 4. Database: port_logistics_planning

Used for **vessel schedules** (planned arrival/departure, TEU capacity) and **planned loads** (which container numbers are assigned to which schedule). This is separate from operations’ `vessel` table: planning is for load planning and capacity; operations is for execution.

### Table: `vessel_schedule`

**Planned vessel call**: planned arrival/departure and TEU capacity. Used to assign containers to a schedule and compute load %.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | BIGINT | No (PK, auto) | Primary key |
| version | BIGINT | Yes | Optimistic lock |
| vessel_name | VARCHAR(128) | No | Vessel name |
| imo_number | VARCHAR(20) | No | IMO number |
| voyage_number | VARCHAR(32) | No | Voyage identifier |
| planned_arrival | DATETIME(6) | No | Planned arrival |
| planned_departure | DATETIME(6) | No | Planned departure |
| teu_capacity | INT | No | Max TEU that can be loaded |
| berth_id | VARCHAR(32) | Yes | Berth |
| created_at | DATETIME(6) | No | Creation time |
| last_modified_at | DATETIME(6) | No | Last update time |

**Relations:**  
- **planned_load** → vessel_schedule: many-to-one (`vessel_schedule_id` → `vessel_schedule.id`). One schedule has many planned loads.

---

### Table: `planned_load`

**Planned assignment** of a container (by number) to a vessel schedule, with TEU for capacity and load % calculation. Unique per (schedule, container_number).

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | BIGINT | No (PK, auto) | Primary key |
| vessel_schedule_id | BIGINT | No | FK → vessel_schedule.id |
| container_number | VARCHAR(20) | No | Container number (logical; not FK to operations.container) |
| teu | INT | No | TEU for this container (1=20ft, 2=40ft) |
| created_at | DATETIME(6) | No | Creation time |
| last_modified_at | DATETIME(6) | No | Last update time |

**Relations:**  
- **planned_load** → **vessel_schedule**: many-to-one (`vessel_schedule_id` → `vessel_schedule.id`).  
- **container_number** is a string reference only; it is not a foreign key to `port_logistics_operations.container`. Planning and operations can be out of sync (e.g. container not yet gated in).

**Unique constraint:** (`vessel_schedule_id`, `container_number`).

---

## 5. Relation diagrams (summary)

### port_logistics_auth

```
app_user  (standalone)
```

### port_logistics_operations

```
client
  ↑ (1)
  │ client_id
  │
container ────── (N) current_location_slot_id ─────→ location_slot
  │
  ├── movement (container_id, from_slot_id, to_slot_id, vessel_id) ──→ location_slot, vessel
  │
  └── assignment (container_id, vessel_id) ──→ vessel

vessel  (referenced by movement.vessel_id, assignment.vessel_id)
```

- **client** ← container (many containers can reference one client).  
- **location_slot** ← container (many containers can reference one slot for current position; in practice at most one container per slot at a time).  
- **container** ← movement (one container, many movements).  
- **container** ← assignment (one container, many assignments over time).  
- **vessel** ← movement, assignment.

### port_logistics_planning

```
vessel_schedule
  ↑ (1)
  │ vessel_schedule_id
  │
planned_load (container_number is string, not FK to operations.container)
```

---

## 6. Cross-database note

- **port_logistics_operations** is the main operational database. **analytics-service** reads it (read-only) for KPIs, throughput, yard occupancy, vessel load factor, dwell time.  
- **port_logistics_planning** is independent: `planned_load.container_number` is a string. The dashboard and planning API use it to compute TEU assigned and load % per schedule; it does not enforce that the container exists in `port_logistics_operations.container`.

---

## 7. Seed scripts (reference)

| Script | Database | Tables affected |
|--------|----------|------------------|
| seed-auth.sql | port_logistics_auth | app_user (insert admin, agent1, client1) |
| create-client.sql | port_logistics_operations | client table + container.client_id column if missing |
| create-location-slot.sql | port_logistics_operations | location_slot table if missing |
| seed-data.sql | port_logistics_operations | client, location_slot, vessel, container, movement |
| seed-planning.sql | port_logistics_planning | vessel_schedule, planned_load |

For **how to run** these, see **docs/COMMANDS.md** and **README.md**.
