# Port Logistics — All Commands Explained

This document lists every command you need to build, run, and seed the project, with a short explanation for each.

---

## 1. Build (from project root)

### Full backend build
```bash
mvn clean install -DskipTests
```
- **mvn** — Maven.
- **clean** — Deletes previous build output (e.g. `target/`).
- **install** — Compiles, runs tests (unless skipped), and installs artifacts into the local Maven repo.
- **-DskipTests** — Skips running tests so the build is faster; use without it when you want tests to run.
- **Why:** Builds all backend modules (service-discovery, api-gateway, auth-service, operations-service, planning-service, analytics-service) so you can run them or build Docker images.

### Build a single service
```bash
mvn clean install -DskipTests -pl api-gateway -am
```
- **-pl api-gateway** — Builds only the `api-gateway` module.
- **-am** — “Also make” dependencies: builds the parent and any modules the selected one depends on.
- **Why:** Use when you changed only one service and want a quicker build.

---

## 2. Docker — Run the whole stack

### Start everything (build images + run)
```bash
docker-compose up --build
```
- **docker-compose** — Runs the stack defined in `docker-compose.yml`.
- **up** — Creates and starts all services (MySQL, Eureka, gateway, auth, operations, planning, analytics).
- **--build** — Rebuilds images before starting (needed after code changes).
- **Why:** One command to build and run the entire backend; logs appear in the terminal. Press `Ctrl+C` to stop.

### Build images only (no run)
```bash
docker-compose build
```
- Builds all service images from their Dockerfiles.
- **Why:** Use when you want to rebuild images but start containers yourself (e.g. with `docker-compose up -d`).

### Run in background (detached)
```bash
docker-compose up -d
```
- **-d** — Detached: containers run in the background; your terminal is free.
- **Why:** Keep the backend running while you work; use `docker-compose down` to stop.

### Stop and remove containers
```bash
docker-compose down
```
- Stops all containers and removes them (data in MySQL volumes is kept unless you use `-v`).
- **Why:** Clean shutdown of the stack.

---

## 3. Seed data (run after the stack is up)

Wait 1–2 minutes after `docker-compose up -d` so MySQL and services are ready, then run these in order.

### 1) Seed auth users (login accounts)
**PowerShell:**
```powershell
Get-Content docker/seed-auth.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_auth
```
**Bash / WSL / Linux:**
```bash
docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_auth < docker/seed-auth.sql
```
- **Get-Content** (PowerShell) / **< file** (Bash) — Sends the SQL file contents into the next command.
- **docker exec -i** — Runs a command inside the running container; **-i** keeps stdin open so the SQL is piped in.
- **port-logistics-mysql** — Name of the MySQL container.
- **mysql -uroot -proot** — MySQL client: user `root`, password `root`.
- **port_logistics_auth** — Database to use (auth DB).
- **What it does:** Inserts users `admin`, `agent1`, `client1` (password: **password**) with roles ADMIN, AGENT, CLIENT and sets them as approved.
- **Why:** So you can log in to the dashboard and use User Management.

### 2) Create client table and link to containers
**PowerShell:**
```powershell
Get-Content docker/create-client.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
```
**Bash:**
```bash
docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations < docker/create-client.sql
```
- **port_logistics_operations** — Operations database.
- **What it does:** Ensures the `client` table exists and that the `container` table has a `client_id` column (and index) so containers can be linked to clients.
- **Why:** Required before seeding containers and movements that reference clients.

### 3) Seed operations data (clients, slots, vessels, containers, movements)
**PowerShell:**
```powershell
Get-Content docker/seed-data.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
```
**Bash:**
```bash
docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations < docker/seed-data.sql
```
- **What it does:** Inserts sample clients, yard slots (location_slot), vessels, containers, and movements (gate-in, gate-out, load, relocate).
- **Why:** Gives the dashboard real data: KPIs, yard grid, container search, movement history, and dropdowns (vessels, slots).

### 4) Seed planning data (vessel schedules and planned loads)
**PowerShell:**
```powershell
Get-Content docker/seed-planning.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_planning
```
**Bash:**
```bash
docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_planning < docker/seed-planning.sql
```
- **port_logistics_planning** — Planning database.
- **What it does:** Inserts vessel schedules (arrival/departure, TEU capacity) and planned container loads.
- **Why:** Powers the Vessel Schedule page (table, assign/unassign containers).

**If your MySQL password is not `root`:** replace `-proot` with `-pYOUR_PASSWORD` in every command above.

---

## 4. Run backend locally (without Docker)

Use these when you want to run services on your machine (you still need MySQL running with the same credentials and databases).

### Start Eureka (must be first)
```bash
mvn -pl service-discovery spring-boot:run
```
- **-pl service-discovery** — Only the service-discovery module.
- **spring-boot:run** — Runs the Spring Boot app.
- **Why:** Other services register here; start it before the gateway and app services.

### Start API Gateway
```bash
mvn -pl api-gateway spring-boot:run
```
- **Why:** All API calls go through the gateway (e.g. http://localhost:8080); it routes to auth, operations, planning, analytics and validates JWT.

### Start application services (any order)
```bash
mvn -pl auth-service spring-boot:run -Dspring-boot.run.profiles=dev
mvn -pl operations-service spring-boot:run -Dspring-boot.run.profiles=dev
mvn -pl planning-service spring-boot:run -Dspring-boot.run.profiles=dev
mvn -pl analytics-service spring-boot:run -Dspring-boot.run.profiles=dev
```
- **-Dspring-boot.run.profiles=dev** — Activates the `dev` profile (e.g. local DB URL, relaxed settings).
- **Why:** Each line starts one microservice; run each in a separate terminal so they all stay up.

---

## 5. Dashboard (React frontend)

### Install dependencies
```bash
cd dashboard
npm install
```
- **npm install** — Installs packages from `package.json`.
- **Why:** Needed once (or after adding/updating dependencies) before running or building the dashboard.

### Run in development mode
```bash
npm run dev
```
- Starts the Vite dev server (usually http://localhost:5173); changes to code reload automatically.
- **Why:** Normal way to work on the UI; the app calls the API through the gateway (backend must be running).

### Production build
```bash
npm run build
```
- Compiles TypeScript and builds the app for production into `dashboard/dist`.
- **Why:** Use this output to deploy the dashboard (e.g. serve with nginx or put behind the gateway).

---

## 6. Check if the backend is running

### List running Docker containers
```bash
docker ps
```
- Lists running containers; you should see `port-logistics-mysql`, Eureka, api-gateway, auth-service, operations-service, planning-service, analytics-service with status “Up”.
- **Why:** Quick check that the stack is up.

### Health check (gateway)
```bash
curl http://localhost:8080/actuator/health
```
- Or open that URL in a browser.
- **Why:** If you get a JSON response (e.g. `{"status":"UP"}`), the gateway (and thus the backend) is reachable.

---

## 7. Phase 2 cross-service smoke test (PowerShell)

Run from project root after the stack is up and seeded:

```powershell
powershell -ExecutionPolicy Bypass -File .\docs\phase2-e2e-smoke.ps1
```

- **What it validates:** login, planning ETA trigger on schedule create/update, planning assignment flow, operations fallback ETA assignment, ETA source priority check, analytics `dataStatus`/`dataMessage`.
- **Credentials used by default:** `admin` / `password` (override with parameters).
- **Custom gateway URL example:**

```powershell
powershell -ExecutionPolicy Bypass -File .\docs\phase2-e2e-smoke.ps1 -GatewayBaseUrl "http://localhost:8080" -Username "admin" -Password "password"
```

---

## 8. Request-ID propagation verification (PowerShell)

Run from project root after rebuilding gateway + services:

```powershell
powershell -ExecutionPolicy Bypass -File .\docs\verify-request-id.ps1
```

- **What it validates:** `X-Request-Id` response header and JSON `requestId` field on unauthorized and authorized calls, plus log correlation in `port-logistics-gateway` and `port-logistics-analytics`.
- **Default credentials:** `admin` / `password`.
- **Use custom request id:**

```powershell
powershell -ExecutionPolicy Bypass -File .\docs\verify-request-id.ps1 -RequestId "demo-request-123"
```

- **Skip log check only:**

```powershell
powershell -ExecutionPolicy Bypass -File .\docs\verify-request-id.ps1 -SkipLogs
```

---

## 9. Negative regression validation (PowerShell)

Run from project root after stack + seed:

```powershell
powershell -ExecutionPolicy Bypass -File .\docs\phase2-negative-regression.ps1
```

- **What it validates:** role denial for CLIENT on planning endpoints, planning capacity violation rejection, operations invalid lifecycle transition rejection.
- **Expected result:** all negative checks return controlled error responses and script ends with `PASSED`.

---

## Quick reference

| Goal                    | Command |
|-------------------------|--------|
| Build all backend       | `mvn clean install -DskipTests` |
| Start full stack        | `docker-compose up --build` |
| Start stack in background | `docker-compose up -d` |
| Seed auth users         | Run the first seed command (auth DB). |
| Seed operations         | Run create-client, then seed-data (operations DB). |
| Seed planning           | Run seed-planning (planning DB). |
| Run Phase 2 smoke test | `powershell -ExecutionPolicy Bypass -File .\docs\phase2-e2e-smoke.ps1` |
| Verify request-id flow | `powershell -ExecutionPolicy Bypass -File .\docs\verify-request-id.ps1` |
| Run negative regression | `powershell -ExecutionPolicy Bypass -File .\docs\phase2-negative-regression.ps1` |
| Run dashboard           | `cd dashboard` then `npm install` and `npm run dev` |
| Check containers        | `docker ps` |
| Check API               | `curl http://localhost:8080/actuator/health` |

---

## URLs

| What        | URL                      |
|------------|---------------------------|
| Eureka     | http://localhost:8761     |
| API (gateway) | http://localhost:8080  |
| Dashboard  | http://localhost:5173    |

**Seeded users:** `admin`, `agent1`, `client1` — password for all: **password**.
