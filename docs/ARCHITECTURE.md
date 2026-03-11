# Port Logistics Platform — Architecture

This document describes the **current architecture** of the Port Logistics Management System: microservices structure, service responsibilities, API endpoints, database schemas, inter-service communication, and frontend integration. It also lists what is missing to make the system complete for a **university project demonstration**.

---

## 1. Microservices Structure

The platform is a **multi-module Maven project** with six backend modules and one frontend application:

| Module | Port | Technology | Role |
|--------|------|------------|------|
| **service-discovery** | 8761 | Spring Cloud Netflix Eureka | Service registry; all app services register here. |
| **api-gateway** | 8080 | Spring Cloud Gateway | Single entry point; routes `/api/*` to backend services; validates JWT. |
| **auth-service** | 8081 | Spring Boot, JPA, JWT | User registration, login; issues JWT. |
| **operations-service** | 8082 | Spring Boot, JPA | Terminal operations: containers, movements, vessels, assignments, yard slots. |
| **planning-service** | 8083 | Spring Boot, JPA | Vessel scheduling and load planning (TEU capacity, planned loads). |
| **analytics-service** | 8084 | Spring Boot, JdbcTemplate | Read-only KPIs and reporting; queries operations DB. |
| **dashboard** | 5173 (dev) | React, Vite, Material UI | Web UI: login, KPIs, throughput chart, vessel schedule, container search. |

- **Build:** `mvn clean install -DskipTests` from root; each service has its own `pom.xml` and optional Dockerfile.
- **Run:** Either all via `docker-compose up` (MySQL + 6 containers) or locally: Eureka → Gateway → auth, operations, planning, analytics (any order).
- **Clean architecture** per app service: `config`, `domain`, `application` (use cases, DTOs), `infrastructure` (persistence, web).

---

## 2. Service Responsibilities

### 2.1 Service Discovery (Eureka)
- Registers and discovers services by name (`auth-service`, `operations-service`, etc.).
- Gateway uses **load-balanced** URIs (`lb://auth-service`) to call instances.
- No business logic; infrastructure only.

### 2.2 API Gateway
- **Routing:** Path-based routing with `StripPrefix=2` so `/api/auth/...` → auth-service receives `/...`.
- **Security:** Global filter validates JWT on all `/api/*` except `/api/auth/login`, `/api/auth/register`, actuator, Swagger.
- **Response:** Returns 401 JSON when token is missing or invalid.
- Does not call databases; stateless.

### 2.3 Auth Service
- **Responsibility:** User identity and JWT issuance.
- **Register:** Creates user in DB, returns JWT.
- **Login:** Validates credentials, returns JWT (with username, role).
- **Persistence:** Single DB `port_logistics_auth`; table `app_user` (id, username, password hash, role).
- **Role:** Stored and sent in JWT; not enforced by gateway (all authenticated users can call all APIs).

### 2.4 Operations Service
- **Responsibility:** Execution of terminal operations — containers, movements, vessels, assignments, yard slots.
- **Domain model:** Container (lifecycle RECEIVED → IN_YARD → ASSIGNED → LOADED/DISCHARGED → GATED_OUT), Movement (GATE_IN, GATE_OUT, LOAD, DISCHARGE, RELOCATE), Vessel (call lifecycle), Assignment (container ↔ vessel), LocationSlot (yard position, FREE/OCCUPIED/BLOCKED/MAINTENANCE).
- **Actions:** Gate-in, gate-out, assign container to vessel, move container (relocate/load/discharge). Each action creates Movement records and updates entity state; no generic CRUD status updates.
- **Persistence:** DB `port_logistics_operations`; tables: `container`, `movement`, `vessel`, `assignment`, `location_slot`.
- **Vessels:** Stored in operations DB; no REST API to create vessels (they are created via seed or would need a dedicated endpoint). Planning service has its own `vessel_schedule` (planning view); no automatic sync with operations `vessel`.

### 2.5 Planning Service
- **Responsibility:** Vessel scheduling and load planning — planned arrival/departure, TEU capacity, assignment of containers (by number) to a schedule with over-capacity prevention.
- **Entities:** VesselSchedule (vesselName, imoNumber, voyageNumber, plannedArrival, plannedDeparture, teuCapacity, berthId), PlannedLoad (containerNumber, teu per vessel).
- **Persistence:** DB `port_logistics_planning`; tables: `vessel_schedule`, `planned_load`.
- **No shared DB with operations:** Planning is independent; vessel schedule in the dashboard comes from this service only.

### 2.6 Analytics Service
- **Responsibility:** Read-only KPIs for the dashboard.
- **Data source:** Same MySQL instance, database `port_logistics_operations` (read-only in concept; same credentials in practice).
- **Technology:** JdbcTemplate + raw SQL aggregations; no JPA.
- **KPIs:** Containers inside terminal (count, TEU), yard occupancy (occupied/total slots), daily throughput (TEU in/out by day), vessel load factor (TEU loaded per vessel), average dwell time (hours from received to gated out).
- **No write operations.**

---

## 3. API Endpoints

All endpoints below are exposed **via the gateway** at `http://localhost:8080`; the gateway strips `/api/<service-prefix>` and forwards to the corresponding service. Authentication: `Authorization: Bearer <JWT>` for all except login/register.

### 3.1 Auth (prefix: `/api/auth`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/login` | No | Body: `{ "username", "password" }` → JWT + username + role |
| POST | `/api/auth/register` | No | Body: `{ "username", "password", "role"? }` → JWT + username + role |

### 3.2 Operations (prefix: `/api/operations`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/operations/containers/search?containerNumber=` | Container tracking: container + movements |
| POST | `/api/operations/gate-in` | Container enters terminal; body: containerNumber, size, type, targetSlotCode?, etc. |
| POST | `/api/operations/assign-container-to-vessel` | Assign container to vessel (LOAD/DISCHARGE); body: containerNumber, vesselId, assignmentType |
| POST | `/api/operations/move-container` | Execute move: RELOCATE / LOAD / DISCHARGE; body: containerId, movementType, toSlotCode?, vesselId? |
| POST | `/api/operations/gate-out` | Container leaves terminal; body: containerNumber |

### 3.3 Planning (prefix: `/api/planning`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/planning/vessel-schedules` | Create schedule (vesselName, imoNumber, voyageNumber, plannedArrival, plannedDeparture, teuCapacity, berthId?) |
| GET | `/api/planning/vessel-schedules` | List all schedules (with teuAssigned, loadPercentage, plannedLoads) |
| GET | `/api/planning/vessel-schedules/{id}` | Get one schedule |
| PUT | `/api/planning/vessel-schedules/{id}` | Update schedule |
| POST | `/api/planning/vessel-schedules/{id}/assign-container` | Assign container (containerNumber, teu?/size?) → load % |
| DELETE | `/api/planning/vessel-schedules/{id}/assignments/{containerNumber}` | Unassign container |

### 3.4 Analytics (prefix: `/api/analytics`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/analytics/dashboard?days=` | All KPIs (containers inside, yard occupancy, avg dwell time, daily throughput, vessel load factor) |
| GET | `/api/analytics/kpis/containers-inside` | Count + TEU inside terminal |
| GET | `/api/analytics/kpis/daily-throughput?days=30` | TEU in/out per day |
| GET | `/api/analytics/kpis/yard-occupancy` | Total slots, occupied, occupancy % |
| GET | `/api/analytics/kpis/vessel-load-factor` | Per-vessel containers + TEU loaded |
| GET | `/api/analytics/kpis/average-dwell-time` | Avg hours + container count (gated-out only) |

---

## 4. Database Schemas

### 4.1 MySQL Instance and Databases
- **Single MySQL 8** (Docker: `port-logistics-mysql`, host port 33060). Three databases:
  - **port_logistics_auth** — auth-service only.
  - **port_logistics_operations** — operations-service (write), analytics-service (read).
  - **port_logistics_planning** — planning-service only.

Init script `docker/init/01-create-databases.sql` creates the three DBs. Schema for operations and planning is created by **JPA `ddl-auto: update`** on first connect; auth same. Optional: `docker/create-location-slot.sql` creates `location_slot` if not present; `docker/seed-data.sql` inserts sample containers, slots, vessels, movements.

### 4.2 port_logistics_auth
| Table | Description |
|-------|-------------|
| **app_user** | id, version, username (unique), password (hash), role, created_at, last_modified_at |

### 4.3 port_logistics_operations
| Table | Description |
|-------|-------------|
| **client** | id, version, name, type, contact, status, created_at, last_modified_at |
| **container** | id, version, container_number (unique), size, type, owner, client_id (FK), status, current_location_slot_id (FK), received_at, gated_out_at, created_at, last_modified_at |
| **movement** | id, version, container_id (FK), from_slot_id (FK), to_slot_id (FK), vessel_id (FK), movement_type, status, completed_at, created_at, last_modified_at |
| **vessel** | id, version, vessel_name, imo_number, voyage_number, berth_id, eta, ata, etd, atd, status, created_at, last_modified_at |
| **assignment** | id, version, container_id (FK), vessel_id (FK), assignment_type, status, planned_at, completed_at, created_at, last_modified_at |
| **location_slot** | id, slot_code (unique), zone, stack, tier, row, status, created_at, last_modified_at |

### 4.4 port_logistics_planning
| Table | Description |
|-------|-------------|
| **vessel_schedule** | id, vessel_name, imo_number, voyage_number, planned_arrival, planned_departure, teu_capacity, berth_id, created_at, last_modified_at |
| **planned_load** | id, vessel_schedule_id (FK), container_number, teu, created_at, last_modified_at |

---

## 5. Communication Between Services

- **Client → Gateway → Backend:** All client requests go to the gateway (8080). Gateway does not call other microservices on behalf of the user; it **routes** the HTTP request to one backend service (auth, operations, planning, or analytics) using Eureka discovery and load balancer (`lb://service-id`).
- **No service-to-service calls:** Operations, planning, and analytics do not call each other. Analytics reads the operations database directly (shared DB); there is no event bus or REST between them.
- **Auth:** Auth-service only issues JWTs. Gateway validates JWT (signature + expiry) with a shared `JWT_SECRET`; no call to auth-service per request.
- **Summary:** Communication is **client ↔ gateway ↔ one backend service**; **analytics ↔ operations DB** (same MySQL, different app).

---

## 6. Frontend Integration

- **Stack:** React 18, Vite, Material UI, Recharts (throughput chart).
- **Entry:** Single SPA; `dashboard/` folder; dev server `npm run dev` → http://localhost:5173.
- **Proxy:** Vite proxies `/api` to `http://localhost:8080` so the app calls the gateway without CORS.
- **Auth flow:** Login/Register via `AuthContext`; JWT and user stored in `localStorage`; `dashboard/src/api/auth.ts` for login/register; all other API calls use `dashboard/src/api/client.ts` which attaches `Authorization: Bearer <token>` and clears auth on 401.
- **API usage:**
  - **Analytics:** `getDashboard` (KPIs, throughput, vessel load, dwell time), `getDailyThroughput`, `getYardOccupancy`, `getVesselLoadFactor` → Dashboard, KPICards, ThroughputChart, VesselLoadChart, Reports.
  - **Planning:** `getVesselSchedules`, `getVesselSchedule`, `createVesselSchedule`, `assignContainerToSchedule`, `unassignContainer` → Vessel Schedule page.
  - **Operations:** `searchContainer`, `getYardSlots`, `getVessels`, `getVessel`, vessel CRUD, `gateIn`, `gateOut`, `assignContainerToVessel`, `moveContainer`, container update/delete, `getMovements`, clients CRUD, `getClientsStats` → Operations, Container Management, Movement History, Vessel Management, Client Management, Reports.
- The dashboard is **read-write**: users perform gate-in, gate-out, move, assign, vessel and client CRUD, container update/delete; only the **CLIENT** role is restricted to read-only on operations, clients, and vessel management.

---

## 7. What Is Missing for a Complete University Demo

To present this as a **complete Port Logistics Management System** in a university project, the following additions are recommended.

### 7.1 Functional Gaps
- **Data entry in the UI:** Add dashboard forms so users can perform gate-in, gate-out, create vessel schedule, and assign containers from the web UI (calling existing APIs). Without this, the system is “monitoring only” for operators.
- **Vessel creation in operations:** Either an API (and optionally UI) to create/update vessels in the operations DB, or clear documentation that vessels are seeded/imported; and optionally **sync or link** planning vessel schedules with operations vessels for a coherent story.
- **Planning seed data:** Optional seed for `port_logistics_planning` so the “Vessel schedule” table is populated in the demo without manual API calls.

### 7.2 Documentation and Consistency
- **Single architecture diagram:** One diagram showing: Client → Gateway → Eureka; Auth / Operations / Planning / Analytics; MySQL with three DBs; Dashboard → Gateway. Include in README or `docs/`.
- **API overview:** One place (e.g. README or `docs/API.md`) listing all endpoints with method, path, and short description (as in Section 3 above).
- **Role-based access (optional):** Document or implement that certain operations (e.g. planning) are restricted by role (e.g. PLANNER), and show it in the demo.

### 7.3 Quality and Robustness (for a stronger demo)
- **Tests:** At least a few unit tests (e.g. one service per domain) and one or two integration tests (e.g. login + dashboard load) so the project shows testing.
- **Error handling:** Consistent error response format across services (e.g. `{ "code", "message" }`) and a short note in the doc.
- **Database migrations:** Use Flyway/Liquibase and turn off `ddl-auto: update` in production so the demo shows a “production-like” schema workflow.

### 7.4 Demo Readiness
- **Runbook:** Short “Demo runbook” in README: 1) Start stack (Docker), 2) Run seed (and planning seed if added), 3) Open dashboard, 4) Login, 5) Show KPIs and container search, 6) (If UI forms added) Show gate-in or vessel schedule creation.
- **Known limitations slide/section:** e.g. “Planning and operations vessels are not synced,” “No pagination on list endpoints,” “Dashboard is read-only except auth” — so the audience knows the scope.

---

## 8. Summary Diagram (Conceptual)

```
[Browser] --> [Dashboard (React, :5173)]
                    |
                    | /api/* (proxy)
                    v
[API Gateway (:8080)] --> [Eureka (:8761)]
    |                        ^
    | lb://auth-service      | register
    | lb://operations-service| register
    | lb://planning-service  | register
    | lb://analytics-service | register
    v                        |
[Auth Service]          [Operations Service] ---> [MySQL :3306]
     |                            |                    |
     | port_logistics_auth        | port_logistics_operations
     |                            |                    ^
     v                            v                    | read
[MySQL :3306]              [Analytics Service] --------+
  port_logistics_auth            |
  port_logistics_operations       |
[Planning Service] -------> [MySQL :3306]
     |                      port_logistics_planning
     v
[MySQL :3306]
  port_logistics_planning
```

This document reflects the **current state** of the repository and can be updated as the architecture evolves.
