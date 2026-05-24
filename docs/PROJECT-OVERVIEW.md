# Port Logistics System — Project overview

This document explains **how the system works**: technology stack, request flow, dashboard, **roles (ADMIN / AGENT / CLIENT)** and what each role can do in the UI and via the API, plus pointers for demos or presentations.

API details and SQL layouts live in **[ARCHITECTURE.md](./ARCHITECTURE.md)** and **[DATABASE-SCHEMA.md](./DATABASE-SCHEMA.md)**. Run commands are in **[COMMANDS.md](./COMMANDS.md)**.

---

## 1. Product purpose

**Port Logistics** is a **container terminal management** platform: gate in/out, **yard** storage, movements, vessel assignment, **vessel schedules** (separate planning service), **KPIs**, and **notifications**. A **Python (FastAPI)** microservice provides **ETA prediction**, consumed by the Java backend (proxy) and shown on the dashboard.

---

## 2. Technology stack (as in the repo)

### Backend (Java)

| Item | Version / choice |
|------|-------------------|
| Java | **17** |
| Spring Boot | **3.2.5** (root Maven parent) |
| Spring Cloud | **2023.0.1** (Eureka, Gateway) |
| Persistence | **Spring Data JPA / Hibernate** (domain services); **JdbcTemplate** (analytics) |
| Database | **MySQL 8** — three databases: `port_logistics_auth`, `port_logistics_operations`, `port_logistics_planning` |
| HTTP security | **JWT** validated at the **gateway**; role and client scope forwarded in headers to `operations-service` |

Maven modules: `service-discovery`, `api-gateway`, `auth-service`, `operations-service`, `planning-service`, `analytics-service`.

### Frontend (`dashboard/`)

| Item | Typical version |
|------|-----------------|
| React | **19** |
| Vite | **7** |
| UI | **Material UI (MUI) 6**, Emotion |
| Charts | **Recharts** |
| i18n | **i18next** / **react-i18next** |
| Routing | **React Router 7** |
| PDF (UI reports) | **jsPDF** + **jspdf-autotable** |

The dev server **proxies** `/api` to `http://localhost:8080` (gateway) — see `dashboard/vite.config.ts`.

### AI ETA (`ai-eta-service/`)

| Item | Typical version |
|------|-----------------|
| Runtime | **Python 3.12** (recommended) |
| API | **FastAPI**, **Uvicorn** |
| ML | **scikit-learn** (regression), **pandas**, **joblib** |

### Infrastructure

- **Docker Compose**: MySQL, Eureka, gateway, Java services, **ai-eta-service** (port **8090**), env vars such as `JWT_SECRET`, `ETA_SERVICE_URL`, etc.
- Service discovery: **Eureka**; the gateway routes to `lb://…`.

---

## 3. End-to-end flow

1. The user opens the **dashboard** (e.g. `http://localhost:5173`).
2. **Login** → `POST /api/auth/login` → JWT + `role` (+ for **CLIENT**, a business id **`operationsClientId`** used to filter data).
3. API calls go to **`/api/...`** → **API Gateway (8080)**: JWT validation, **`X-User-Role`** header, and for clients **`X-Client-Id`** (see `JwtValidationGlobalFilter` in `api-gateway`).
4. Spring services registered on **Eureka** receive traffic after **path prefix stripping** (e.g. `/api/operations/...` on the client becomes the path expected inside the service).
5. **SSE**: the browser opens `EventSource` on `/api/operations/events/stream?token=…` to receive near–real-time operation events (activity feed, charts, etc.).

---

## 4. Roles: what each role can do

Roles are **normalized strings**: `ADMIN`, `AGENT`, `CLIENT`. **Navigation** and **API guards** are not the same: the UI hides staff pages from clients, and **`operations-service`** rejects sensitive actions when the role is not allowed.

### 4.1 ADMIN

**Purpose**: governance, users, policies, cross-terminal view.

**UI (sidebar + typical pages)**  
- Everything an agent sees **plus**: **Admin governance** (`/admin-governance`), **User management** (`/user-management`).  
- **Main dashboard** (`/`) with KPIs, charts, container search, schedule table, live activity, ETA widget, client stats.  
- **Shortcuts** (`RoleQuickActions`): users, governance, clients, vessels, reports.

**Default home after login**  
- **`/admin-governance`** (`homePathForRole` in `dashboard/src/utils/roleHome.ts`).

**API (from `OperationsController`)**  
- **ADMIN-only**: read/write **governance policies** (`GET/PUT /admin/policies`).  
- **Same as AGENT**: gate in/out, movements, vessels (operations CRUD), slot create/update, ETA predict via operations, agent queue / exception tooling, etc.  
- **Broad read**: container search, movements, yard slots **without** client filter (client scope is `null` for ADMIN/AGENT).

### 4.2 AGENT

**Purpose**: run day-to-day terminal operations.

**UI**  
- **Dashboard** (`/`), **Operations** (gate in/out, etc.), **Containers**, **Vessel schedule** (planning), **Vessel management** (operations DB vessels), **Yard**, **Recent activity**, **Movements**, **Clients**, **Reports**, **Agent queue** (`/agent-queue`), **Notifications**.  
- **No** access to **admin-only** pages (global governance, strict user management per `adminOnly` in the sidebar).

**Default home**  
- **`/agent-queue`** (operational queue / issues).

**API**  
- Same as admin for everything behind **`requireAgentOrAdmin`**: vessel/slot CRUD, **gate-in**, **assign-container-to-vessel**, **move-container**, **gate-out**, ETA via `POST /eta/predict-eta`, client request handling (`/agent/requests`, statuses, exceptions, etc.).

### 4.3 CLIENT

**Purpose**: **restricted portal** — track **their** containers, filtered yard view, movement history, alerts, and **requests** to the terminal.

**UI**  
- Clients **do not** see the staff dashboard on `/`: redirect to **`/client-home`**.  
- **Allowed paths** (`AppLayout` + `Sidebar`):  
  `/client-home`, `/client-container-detail`, `/client-reports`, `/client-requests`, **`/yard`**, **`/movements`**, **`/notifications`**.  
- Any other URL → redirect to **`/client-home`**.

**API**  
- **Filtered reads**: `GET /containers/search`, `GET /movements`, `GET /yard-slots` use **`X-Client-Id`** so only that client’s data is returned.  
- **Client portal**: alerts `GET /client/alerts`, requests `POST/GET/DELETE /client/requests/...` — **`requireClientScopeId`** (CLIENT role + valid client header).  
- **Denied** on API: gate in/out, assign/move/delete container, vessel/slot CRUD, ETA predict (**`requireAgentOrAdmin`**), admin policies, agent exception-resolution endpoints.

**Important**: a CLIENT account must be **linked correctly** in data (`operationsClientId` in JWT / auth) or client-scoped calls may fail with a business error such as *Client scope is required*.

---

## 5. Dashboard and pages (by route)

All routes below are children of **`AppLayout`** (`dashboard/src/App.tsx`).

| Route | Primary roles | Summary |
|-------|----------------|---------|
| `/` | ADMIN, AGENT | **Dashboard**: KPI cards (`KPICards`), throughput (`ThroughputChart`), vessel load (`VesselLoadChart`), container search, SSE activity (`LiveActivityFeed`), schedule table (`VesselScheduleTable`), client stats (`ClientStatsWidget`), **ETA** widget (`EtaPredictionWidget`), sync status, role shortcuts. |
| `/agent-queue` | ADMIN, AGENT | Operational queue: client requests, overdue items, relocate suggestions, bulk / exception resolution (per page implementation). |
| `/admin-governance` | ADMIN | Governance policy settings, management indicators. |
| `/user-management` | ADMIN | Account approval / user administration (including pending users). |
| `/operations` | ADMIN, AGENT | **Gate In / Gate Out** forms and related operational flows. |
| `/containers` | ADMIN, AGENT | Search and container management (staff-only actions). |
| `/vessels` | ADMIN, AGENT | **Planning**: create/update schedules, assign containers to schedules (**planning-service**). |
| `/vessel-management` | ADMIN, AGENT | **Vessels** in the **operations** database (list, create, edit). |
| `/yard` | ADMIN, AGENT, CLIENT | **Yard slot** view; data filtered for clients. |
| `/activity` | ADMIN, AGENT | Detailed recent activity. |
| `/movements` | ADMIN, AGENT, CLIENT | Paginated **movement** history; client filtering. |
| `/clients` | ADMIN, AGENT | **Client** management (accounts / terminal links). |
| `/reports` | ADMIN, AGENT | Exportable reports (PDF / tables per page). |
| `/notifications` | All | **Notifications** (read, mark read / mark all read). |
| `/client-home` | CLIENT | Client portal home (summary, links to sub-pages). |
| `/client-container-detail` | CLIENT | Detail for a container in the client’s scope. |
| `/client-reports` | CLIENT | Simplified client-side reports. |
| `/client-requests` | CLIENT | Create / track **requests** to agents. |

**Keyboard shortcut**: **Ctrl+K** (or **Cmd+K**) opens the **command palette** (quick navigation + “mark all notifications read”) — see `AppLayout.tsx`.

---

## 6. Real time (SSE)

- After login, `OperationsEventProvider` opens an **`EventSource`** on  
  `/api/operations/events/stream?token=<JWT>`.
- `operation` events feed the context (`events`, `lastEventAt`, `connected`).
- Components (e.g. activity feed, charts) can **refresh** when `lastEventAt` changes.

---

## 7. Backend services (short reference)

| Service | Typical port | Role |
|---------|--------------|------|
| Eureka | 8761 (host often mapped, e.g. 18761) | Instance registry |
| API Gateway | 8080 | JWT, `/api/*` routing |
| auth-service | 8081 | Accounts, JWT, client ↔ `operationsClientId` link |
| operations-service | 8082 | Core terminal domain + notifications + ETA proxy + SSE |
| planning-service | 8083 | Schedules, planned loads, TEU capacity |
| analytics-service | 8084 | Read-only aggregations on the operations DB |
| ai-eta-service | 8090 | `/health`, `/predict-eta` (snake_case JSON on the Python side) |

---

## 8. Useful files in the repo

| File | Purpose |
|------|---------|
| [COMMANDS.md](./COMMANDS.md) | Docker, SQL seeds, smoke tests |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Endpoints, known limits, logical diagram |
| [DASHBOARD-GUIDE.md](./DASHBOARD-GUIDE.md) | Dashboard user guide |
| [DASHBOARD-DEMO-FOR-TEACHER.md](./DASHBOARD-DEMO-FOR-TEACHER.md) | Spoken demo script |
| [TERMINAL-DOMAIN-MODEL.md](./TERMINAL-DOMAIN-MODEL.md) | Container states, movements, traceability |
| [REVIEW-AND-IMPROVEMENTS.md](./REVIEW-AND-IMPROVEMENTS.md) | Changelog of delivered improvements |
| `docs/*.puml` | UML diagrams (use case, sequence, class) — PlantUML or IDE extension |
| `ai-eta-service/README.md` | Dataset, training, curl, OpenAPI |

---

## 9. Known limitations (academic / local demo)

- The **gateway** authenticates; **fine-grained authorization** is mainly in **`operations-service`** (`X-User-Role` headers). Other services may differ — verify before exposing new endpoints.
- **Planning** and **operations** each have their own vessel/schedule model; full automatic sync is not described here (see ARCHITECTURE).
- **Secrets** in local compose: change for production (JWT rotation, HTTPS, secret manager).

---

*Derived from the repository source (structure, controllers, dashboard). Update this file when routes or security rules change materially.*
