# Port Logistics Platform

Production-grade microservices backend for port logistics. Built with Java 17, Spring Boot, Spring Cloud (Eureka + Gateway), MySQL, and Hibernate/JPA.

## Architecture

| Service             | Port | Description                    |
|---------------------|------|--------------------------------|
| service-discovery   | 8761 | Eureka server (registry)       |
| api-gateway         | 8080 | Spring Cloud Gateway (entry)   |
| auth-service        | 8081 | Authentication & authorization|
| operations-service  | 8082 | Port operations execution      |
| planning-service    | 8083 | Planning & scheduling          |
| analytics-service   | 8084 | Analytics & reporting          |
| ai-eta-service      | 8090 | AI ETA prediction API (FastAPI)|

Each service is **independently deployable** and uses **clean architecture** (domain, application, infrastructure layers).  
The AI ETA microservice exposes:
- `GET /health`
- `POST /predict-eta` with payload `{distance, speed, weather, traffic}`.

**Project overview** (roles, dashboard routes, tech stack, how it fits together): **[docs/PROJECT-OVERVIEW.md](docs/PROJECT-OVERVIEW.md)**.  
**Full architecture** (microservices, APIs, databases, communication, frontend, and gaps for a complete demo): **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.  
**Senior review and production-like improvements** (new pages, API integration, analytics): **[docs/REVIEW-AND-IMPROVEMENTS.md](docs/REVIEW-AND-IMPROVEMENTS.md)**.  
**Phase 2 release notes** (security/domain hardening + migration): **[docs/RELEASE-NOTES-PHASE2.md](docs/RELEASE-NOTES-PHASE2.md)**.  
**Phase 2 E2E smoke script** (cross-service validation): **[docs/phase2-e2e-smoke.ps1](docs/phase2-e2e-smoke.ps1)**.  
**Dashboard guide** (what each page shows and how it works): **[docs/DASHBOARD-GUIDE.md](docs/DASHBOARD-GUIDE.md)**.  
**All commands explained** (build, run, seed, check): **[docs/COMMANDS.md](docs/COMMANDS.md)**.

## Prerequisites

- Java 17+
- Maven 3.8+
- MySQL 8+ (for auth, operations, planning, analytics)

## Build

From the project root:

```bash
mvn clean install -DskipTests
```

Build a single service (e.g. api-gateway):

```bash
mvn clean install -DskipTests -pl api-gateway -am
```

## Run locally

1. **Start MySQL** and ensure a user `root` with password `root` (or set `DB_PASSWORD` and create DBs as needed).

2. **Start Eureka** (must be first):

```bash
mvn -pl service-discovery spring-boot:run
```

3. **Start API Gateway**:

```bash
mvn -pl api-gateway spring-boot:run
```

4. **Start application services** (any order):

```bash
mvn -pl auth-service spring-boot:run -Dspring-boot.run.profiles=dev
mvn -pl operations-service spring-boot:run -Dspring-boot.run.profiles=dev
mvn -pl planning-service spring-boot:run -Dspring-boot.run.profiles=dev
mvn -pl analytics-service spring-boot:run -Dspring-boot.run.profiles=dev
```

- Eureka dashboard: http://localhost:8761  
- API via gateway: http://localhost:8080 (e.g. `/api/auth/...`, `/api/operations/...`)

## Auth & API usage (JWT)

The **auth-service** issues JWTs; the **api-gateway** validates them for all `/api/*` routes except login, register, actuator, and Swagger.

- **Register**: `POST http://localhost:8080/api/auth/register`  
  Body: `{"username":"operator1","password":"secret"}`  
  Response: `{"token":"...","username":"operator1","role":"USER"}`

- **Login**: `POST http://localhost:8080/api/auth/login`  
  Body: `{"username":"operator1","password":"secret"}`  
  Response: `{"token":"...","username":"operator1","role":"USER"}`

- **Protected calls**: send the JWT in the header:  
  `Authorization: Bearer <token>`  
  Example: `GET http://localhost:8080/api/analytics/dashboard` with that header.

- **Config**: Use the same `JWT_SECRET` for auth-service and api-gateway (e.g. in env or `application.yml`). Default is a dev-only value; set a strong secret in production.

- **Swagger**: Auth API docs at `http://localhost:8081/swagger-ui.html`. Operations/planning docs on their service ports or via gateway at `/api/operations/swagger-ui.html`, `/api/planning/swagger-ui.html` (no token required for docs).

## Docker deployment

**Start the entire platform with one command:**

```bash
docker-compose up --build
```

- **Prerequisites**: Docker and Docker Compose.
- **What runs**: MySQL 8, service-discovery (Eureka), api-gateway, auth-service, operations-service, planning-service, analytics-service. Databases are created automatically (`docker/init/01-create-databases.sql`); JPA uses `ddl-auto: update` so schema is applied on first connect.
- **What runs**: MySQL 8, service-discovery (Eureka), api-gateway, auth-service, operations-service, planning-service, analytics-service, and `ai-eta-service` (FastAPI). Databases are created automatically (`docker/init/01-create-databases.sql`); JPA uses `ddl-auto: update` so schema is applied on first connect.
- **Environment**: Copy `.env.example` to `.env` and adjust. Main variable: `MYSQL_ROOT_PASSWORD` (default `root`). All service config is overridden via environment in `docker-compose.yml` (datasource URL with host `mysql`, Eureka URL `http://service-discovery:8761/eureka/`).
- **Health checks**: Every service and MySQL have a healthcheck. Gateway and app services start only after MySQL and Eureka are healthy.
- **URLs** (from host): Eureka http://localhost:8761, API http://localhost:8080, MySQL localhost:33060 (override with `MYSQL_PORT` in `.env`).

To build images without starting: `docker-compose build`. To run in background: `docker-compose up -d`.

**Seed data (optional)** — To load sample data so **all dashboard pages** show data (KPIs, yard grid, vessel schedule, container search, movement history) and to have **users with roles** (ADMIN, AGENT, CLIENT), run after the stack is up (wait 1–2 min after `docker compose up -d`):

```powershell
# From project root — Windows PowerShell (run all three)
Get-Content docker/seed-auth.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_auth
Get-Content docker/create-client.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
Get-Content docker/seed-data.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
Get-Content docker/seed-planning.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_planning
```

```bash
# Git Bash / WSL / Linux (run all four)
docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_auth < docker/seed-auth.sql
docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations < docker/create-client.sql
docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations < docker/seed-data.sql
docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_planning < docker/seed-planning.sql
```

- **seed-auth.sql** — Auth DB: users **admin** (ADMIN), **agent1** (AGENT), **client1** (CLIENT). Default password for all: **password**. Run after auth-service has started so `app_user` exists.
- **create-client.sql** — Operations DB: creates `client` table and `container.client_id` if not present. Run before seed-data if you use client-linked containers.
- **seed-data.sql** — Operations DB: clients, location slots (yard grid), vessels, containers, movements (gate-in/out, load, relocate). Powers Dashboard KPIs, Yard Slots page, Container search, Movement history, Operations dropdowns.
- **seed-planning.sql** — Planning DB: vessel schedules and planned loads. Powers Vessel Schedule page (table with load % and assign/unassign).

If your MySQL password is not `root`, replace `-proot` with `-pYOUR_PASSWORD`.

## Configuration

- **Default DB**: `root` / `root`, databases created on first run (`port_logistics_auth`, `port_logistics_operations`, etc.).
- **Override**: set `DB_PASSWORD` and/or `EUREKA_URI` (e.g. `http://eureka:8761/eureka/` in Docker).
- **Profiles**: use `dev` for local (e.g. `spring.profiles.active=dev`) for relaxed JPA and debug logging.

## Clean architecture (per app service)

- **config**: Spring and infrastructure configuration (Web, JPA).
- **domain**: Entities and domain logic (no framework).
- **application**: Use cases, ports (interfaces), DTOs.
- **infrastructure**: Persistence (JPA repositories), adapters, external APIs.

## Terminal domain model (operations-service)

The **operations-service** implements a real terminal operations model (not simple CRUD):

- **Container** — lifecycle (RECEIVED → IN_YARD → ASSIGNED → LOADED/DISCHARGED → GATED_OUT), current yard position.
- **Movement** — one physical move (LOAD, DISCHARGE, RELOCATE, GATE_IN, GATE_OUT); primary traceability.
- **Vessel** — vessel call (EXPECTED → ARRIVED → BERTHED → OPERATIONS_* → DEPARTED).
- **Assignment** — container assigned to vessel (load/discharge) or delivery; lifecycle (PENDING → CONFIRMED → IN_PROGRESS → COMPLETED/CANCELLED).
- **LocationSlot** — yard position (zone/stack/tier/row); status FREE/OCCUPIED/BLOCKED/MAINTENANCE.

Entity relationships, lifecycle states, and traceability are described in **[docs/TERMINAL-DOMAIN-MODEL.md](docs/TERMINAL-DOMAIN-MODEL.md)**.

### Action-driven API (operations-service)

All operations create **Movement** records and update container/slot/assignment state (no generic CRUD status updates):

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/operations/gate-in` | Container enters terminal; optional `targetSlotCode` to stack in yard. |
| POST | `/api/operations/assign-container-to-vessel` | Assign container to vessel (LOAD or DISCHARGE). |
| POST | `/api/operations/move-container` | Execute move: RELOCATE (yard-to-yard), LOAD (to vessel), DISCHARGE (from vessel to slot). |
| POST | `/api/operations/gate-out` | Container leaves terminal; frees slot if in yard. |
| GET | `/api/operations/events/stream` | **SSE**: real-time stream of operations events (gate-in, gate-out, move, assign). Use `?token=<JWT>` for auth (EventSource cannot send headers). |

Via gateway: `POST http://localhost:8080/api/operations/gate-in` (body: JSON, see DTOs in `application.dto`).

**Real-time updates**: After each gate-in, gate-out, move-container, or assign-container-to-vessel, the operations-service broadcasts an event over SSE. The dashboard subscribes to `GET /api/operations/events/stream?token=<JWT>`, refetches KPIs and throughput when events arrive, and shows a live activity feed of container movements.

### AI ETA prediction integration

- **Assignment report** (dataset rules, Random Forest, metrics, API table, tests, demo scenarios): [`docs/AI-ETA-ASSIGNMENT.md`](docs/AI-ETA-ASSIGNMENT.md)
- **Conformité cahier des charges (stage / entreprise, FR)** : [`docs/CONFORMITE-CAHIER-DES-CHARGES-ETA-STAGE.md`](docs/CONFORMITE-CAHIER-DES-CHARGES-ETA-STAGE.md)
- Direct AI service endpoint: `POST http://localhost:8090/predict-eta`
- Gateway route endpoint: `POST http://localhost:8080/api/eta/predict-eta`
- Operations proxy endpoint (authenticated): `POST http://localhost:8080/api/operations/eta/predict-eta`
- Planning lifecycle trigger: creating/updating a vessel schedule now predicts ETA from schedule context (`distanceKm`, `speedKmh`, `weather`, `traffic`) and stores ETA snapshot on schedule response fields.
- Auto ETA hook in operations flow: `POST /api/operations/assign-container-to-vessel` now enriches response with optional `etaPredictedHours`, `etaConfidenceScore`, and `etaAutoTriggered` (mock inputs configurable via `AI_ETA_AUTO_HOOK_*` env vars). The hook also stores the latest ETA snapshot on both vessel and container details (`lastEtaPredictedHours`, `lastEtaConfidenceScore`, `lastEtaPredictedAt`).

Example request body:

```json
{
  "distance": 1200,
  "speed": 30,
  "weather": "calm",
  "traffic": "medium"
}
```

## Planning (planning-service)

**Vessel scheduling and load planning**: schedule arrival/departure, define TEU capacity, assign containers to a vessel with over-capacity prevention and automatic load % calculation.

- **VesselSchedule** — planned arrival/departure, TEU capacity, berth.
- **PlannedLoad** — container number + TEU per vessel; capacity enforced on assign.

### Endpoints (via gateway)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/planning/vessel-schedules` | Create vessel schedule (vesselName, imoNumber, voyageNumber, plannedArrival, plannedDeparture, teuCapacity, optional berthId). |
| GET | `/api/planning/vessel-schedules` | List all schedules (with teuAssigned, loadPercentage, plannedLoads). |
| GET | `/api/planning/vessel-schedules/{id}` | Get one schedule. |
| PUT | `/api/planning/vessel-schedules/{id}` | Update schedule/capacity. |
| POST | `/api/planning/vessel-schedules/{id}/assign-container` | Assign container (containerNumber, optional teu or size "20"/"40"); returns load %. Rejects if over capacity or duplicate. |
| DELETE | `/api/planning/vessel-schedules/{id}/assignments/{containerNumber}` | Unassign container. |

Load percentage = (teuAssigned / teuCapacity) × 100, computed on each assign and on every schedule read.

## Analytics (analytics-service)

**Read-only** dashboard KPIs. Uses **JdbcTemplate** and aggregated SQL against the **operations** database (no JPA). Datasource: `port_logistics_operations` (same as operations-service); use a read-only user in production.

### KPIs

| KPI | Description |
|-----|-------------|
| Containers inside terminal | Count and TEU of containers with status ≠ GATED_OUT |
| Daily throughput | TEU in/out per day (GATE_IN / GATE_OUT movements) |
| Yard occupancy rate | Occupied slots / total (FREE + OCCUPIED) slots |
| Vessel load factor | Containers and TEU loaded per vessel (completed LOAD movements) |
| Average dwell time | Mean hours from received_at to gated_out_at (gated-out containers only) |

### Endpoints (via gateway)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/analytics/dashboard` | All KPIs (`?days=30` for daily throughput window) |
| GET | `/api/analytics/kpis/containers-inside` | Containers inside terminal |
| GET | `/api/analytics/kpis/daily-throughput` | Daily TEU in/out (`?days=30`) |
| GET | `/api/analytics/kpis/yard-occupancy` | Yard occupancy rate |
| GET | `/api/analytics/kpis/vessel-load-factor` | TEU loaded per vessel |
| GET | `/api/analytics/kpis/average-dwell-time` | Average dwell time (hours) |

Example: `GET http://localhost:8080/api/analytics/dashboard`

## Dashboard (React)

A **React** monitoring dashboard lives in `dashboard/`: Material UI, industrial dark theme, KPI cards, throughput chart (Recharts), vessel schedule table, container tracking search, and **live activity feed**. It talks to the gateway (`/api/analytics`, `/api/planning`, `/api/operations`). **Real-time**: the dashboard subscribes to Server-Sent Events (`/api/operations/events/stream`) so KPIs and the activity feed update automatically when new operations occur.

- **Login**: Use **Login** or **Register** in the header; the app stores the JWT and sends it on every API request. **KPIs and other data require you to be logged in.** If you see "Failed to load KPIs", ensure the backend is running (e.g. `docker compose up -d`) and that you are logged in. If you get 401, log in again.
- **Run**: `cd dashboard && npm install && npm run dev`, then open http://localhost:5173. Requires the backend (and gateway) running so the Vite proxy can forward `/api` to port 8080.
