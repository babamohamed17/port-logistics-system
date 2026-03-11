# Dashboard Guide — Every Page Explained

This document explains **what the dashboard is**, **what each page contains**, and **how it works** (including which backend APIs it uses).

---

## What is the dashboard?

The **dashboard** is a **React web application** (in the `dashboard/` folder) that lets you:

- **View** terminal KPIs, yard occupancy, vessel schedules, and container data.
- **Perform** operations: gate-in, gate-out, move containers, assign containers to vessels or schedules.
- **Track** containers by number and see their movement history.
- **Manage** vessel schedules (create, assign/unassign containers) and **clients** (backend CRUD; clients are linked to containers).

The dashboard talks to your **backend** (running in Docker) through the **API Gateway** at `http://localhost:8080`. You must **log in** (or register) to see most data; the app sends a JWT token with every request.

**Run the dashboard:** From the project root, run `cd dashboard && npm install && npm run dev`, then open **http://localhost:5173**. Ensure the backend is running (`docker-compose up -d`).

**To see data on every page**, run the seed scripts after the stack is up (see README “Seed data”): `docker/seed-auth.sql` (users and roles: admin/agent1/client1, password **password**), `docker/create-client.sql` and `docker/seed-data.sql` (operations: clients, slots, vessels, containers, movements), and `docker/seed-planning.sql` (planning: vessel schedules and planned loads). Then log in and open each page.

---

## Layout (same on every page)

- **Sidebar (left)**  
  Navigation: Dashboard, Operations, Container Management, Vessel Schedule, Yard Slots, Recent Operations, Movement History, Client Management, Reports. Click an item to open that page.

- **Header (top)**  
  - **Theme switcher** (sun/moon icon): switch between light and dark mode.  
  - **Language** (EN / FR / العربية): change language; Arabic switches the layout to RTL and uses the Tajawal font.  
  - **Login / Register / Logout**: authenticate. You must be logged in to load KPIs and most API data.

- **Main content**  
  The current page content is shown below the header. Each page has a **title** and **subtitle** at the top.

---

## Page 1 — Dashboard (home)

**Path:** `/` (home)

**What it has:**

- **KPI cards** (top):  
  - Containers inside terminal (count + TEU)  
  - Yard occupancy (%)  
  - Average dwell time (hours)  
  Data comes from **analytics-service** (`GET /api/analytics/dashboard`). Cards refresh when you log in and when a new **operations event** arrives (SSE).

- **Throughput chart**:  
  Line chart of TEU in/out per day (last 30 days). Same analytics API. Refreshes on login and on operations events.

- **Vessel load chart**:  
  Bar chart: TEU loaded per vessel. From analytics (`/api/analytics/kpis/vessel-load-factor`). Refreshes on events.

- **Container search**:  
  Same as the “Container Management” page: type a container number and click Search to see status, slot, and movement list. Uses **operations-service** (`GET /api/operations/containers/search`).

- **Live activity feed**:  
  Real-time list of operations events (gate-in, gate-out, move, assign). The app subscribes to **Server-Sent Events** from `GET /api/operations/events/stream?token=<JWT>`. When someone performs an operation, the event appears here and the KPI cards/charts refetch.

- **Vessel schedule table**:  
  List of vessel schedules (vessel name, voyage, arrival, departure, load %, TEU). From **planning-service** (`GET /api/planning/vessel-schedules`). No assign/unassign here; use the “Vessel Schedule” page for that.

- **Stats by client**:  
  Table of clients with **container count** and **TEU** per client. From **operations-service** `GET /api/operations/clients/stats`. Only clients that have at least one container linked appear with non-zero counts.

**How it works:**  
The page loads dashboard KPIs and throughput when you are logged in. The **OperationsEventProvider** keeps an SSE connection to the operations service; when an event is received, `lastEventAt` updates and the KPI cards, throughput chart, and vessel load chart refetch so the dashboard stays up to date.

---

## Page 2 — Operations

**Path:** `/operations`

**What it has:**

Four **forms** (cards):

1. **Gate In**  
   - Container number, size (20/40 ft), type (DRY/REEFER/TANK), optional **client** (dropdown from backend), optional owner free text, optional target slot code.  
   - **Action:** Registers a container entering the terminal; optionally assigns it to a yard slot.  
   - **API:** `POST /api/operations/gate-in`.  
   - After success, an event is broadcast over SSE, so the dashboard and live feed update.

2. **Gate Out**  
   - Container number only.  
   - **Action:** Records the container leaving the terminal.  
   - **API:** `POST /api/operations/gate-out`.

3. **Assign to vessel**  
   - Container number, vessel (dropdown from `GET /api/operations/vessels`), assignment type (LOAD or DISCHARGE).  
   - **Action:** Assigns a yard container to a vessel for loading or discharge.  
   - **API:** `POST /api/operations/assign-container-to-vessel`.

4. **Move container**  
   - Container number, movement type: **RELOCATE** (yard → yard), **LOAD** (yard → vessel), **DISCHARGE** (vessel → yard).  
   - Depending on type: from-slot and to-slot (RELOCATE), vessel + optional from-slot (LOAD), vessel + to-slot (DISCHARGE). Slots come from `GET /api/operations/yard-slots`, vessels from `GET /api/operations/vessels`.  
   - **Action:** The app first resolves the container number to an ID via `GET /api/operations/containers/search`, then calls `POST /api/operations/move-container` with the chosen type and slot/vessel IDs.

**How it works:**  
On load, the page fetches vessels and yard slots for the dropdowns. When you submit a form, the app calls the corresponding API; success/error messages appear under the form. Successful operations trigger SSE events, so the main dashboard and live feed update.

---

## Page 3 — Container Management

**Path:** `/containers`

**What it has:**

- A short description and the **Container search** component: input for container number + Search button.  
- **Result:** Container number, status, current slot, received/gated-out dates, and a **table of movements** (type, status, from slot, to slot, completed time).

**How it works:**  
Same as the container search on the Dashboard: **operations-service** `GET /api/operations/containers/search?containerNumber=...`. No data is stored in the dashboard; it only displays what the backend returns.

---

## Page 4 — Vessel Schedule

**Path:** `/vessels`

**What it has:**

- **“Create schedule”** button: opens a dialog to create a new vessel schedule (vessel name, IMO, voyage, planned arrival/departure, TEU capacity, optional berth).  
  - **API:** `POST /api/planning/vessel-schedules`.

- **Vessel schedule table** (with pagination):  
  Columns: Vessel, Voyage, Arrival, Departure, Load %, TEU (assigned/capacity), **Actions**.  
  - **Assign:** Opens a dialog to assign a container to that schedule (container number + size).  
    - **API:** `POST /api/planning/vessel-schedules/{id}/assign-container`.  
  - **Unassign:** Opens a dialog listing containers assigned to that schedule; each has an “Unassign” button.  
    - **API:** `DELETE /api/planning/vessel-schedules/{id}/assignments/{containerNumber}`.

**How it works:**  
Schedules are loaded with `GET /api/planning/vessel-schedules`. After create/assign/unassign, the table refetches. Load % and TEU come from the planning service (TEU assigned / TEU capacity).

---

## Page 5 — Yard Slots

**Path:** `/yard`

**What it has:**

- **Yard occupancy** (top-left card): Percentage and “X occupied / Y total slots”. From **analytics-service** `GET /api/analytics/kpis/yard-occupancy`.

- **Terminal grid**:  
  A grid of yard slots. Each slot is a colored cell:  
  - **Green** = FREE  
  - **Orange** = OCCUPIED  
  - **Red** = BLOCKED or MAINTENANCE  
  Clicking a slot opens a dialog with slot code, zone, stack, tier, row, status, and (if occupied) container number, size, type, status.  
  Slot list from **operations-service** `GET /api/operations/yard-slots`.

**How it works:**  
Occupancy is fetched once on load. The grid is built from the yard-slots API; the dialog only shows the data of the clicked slot (no extra API call).

---

## Page 6 — Recent Operations

**Path:** `/activity`

**What it has:**

- An **activity feed** built from **current analytics data** (not from a dedicated “recent operations” API):  
  - Containers inside terminal (count + TEU)  
  - Yard occupancy summary  
  - Last day’s throughput (TEU in/out)  
  - First two vessels from vessel load factor  

If there is no data, a single message explains that gate-in, gate-out, or load operations will produce activity.

**How it works:**  
The page calls `GET /api/analytics/dashboard?days=7` and turns that into a list of “activity” items (terminal state, yard, throughput, vessel load). So it’s a **summary view** of analytics, not a live operations log. The **Dashboard** page’s “Live activity” feed is the one that shows real-time operations via SSE.

---

## Page 7 — Movement History

**Path:** `/movements`

**What it has:**

1. **Search by container** — Input container number and Search. Result: container details and a table of that container's movements (type, status, from/to slot, completed). API: `GET /api/operations/containers/search?containerNumber=...`.
2. **Tous les mouvements (terminal)** — Filters: From date, To date, Type (GATE_IN, GATE_OUT, LOAD, DISCHARGE, RELOCATE or All). Table of all movements with pagination; **Export CSV** downloads the current page. API: `GET /api/operations/movements?from=...&to=...&type=...&page=0&size=50`.

**How it works:**  
Container search uses the same API as Container Management. The "Tous les mouvements" section uses **operations-service** `GET /api/operations/movements?from=...&to=...&type=...&page=...&size=...`. The response includes a `movements` array; the page displays it in a table. So “Movement History” is **two modes**: one container’s full movement list.

---

## Page 8 — Client Management

**Path:** `/clients`

**What it has:**

- **“Add client”** button: opens a dialog (name, type: Shipping line / Trucking / B2B, contact, status: Active/Inactive).  
- **Table** of clients: ID, Name, Type, Contact, Status, **Actions** (Edit, Delete). Delete shows Confirm/Cancel.  
- **Pagination** at the bottom (rows per page: 5, 10, 25, 50).

**How it works:**  
Clients are stored in the **backend** (operations-service). The page uses **operations-service** `GET /api/operations/clients`, `POST /api/operations/clients`, `PUT /api/operations/clients/{id}`, `DELETE /api/operations/clients/{id}`. Containers can be **linked to a client** via the Gate-in form or the Edit container dialog (client dropdown). You cannot delete a client that still has containers assigned; reassign or remove those containers first.

---

## Page 9 — Rapports (Reports)

**Path:** `/reports`

**What it has:**

- **Période** : champs « Du » et « Au » (date) pour filtrer les rapports par période.
- **Export des données (CSV)** :  
  - **Export CSV — Mouvements (période)** : télécharge tous les mouvements entre les deux dates (ou tous si période vide).  
  - **Export CSV — Clients** : liste des clients (ID, nom, type, contact, statut).  
  - **Export CSV — Navires** : liste des navires (ID, nom, IMO, voyage, statut).
- **Génération de rapports PDF** :  
  - **Générer rapport PDF** : produit un PDF avec le titre « Port Logistics — Rapport », la période, la date de génération, un résumé des KPIs (conteneurs dans le terminal, taux d’occupation, temps de séjour moyen), puis un tableau des mouvements sur la période.

**How it works:**  
The page uses **operations-service** `GET /api/operations/movements` (with optional `from`/`to` for the period) and **analytics-service** `GET /api/analytics/dashboard?days=...` for the PDF summary. CSV is built in the browser from the same APIs. PDF is generated in the browser with **jsPDF** and **jspdf-autotable**.

---

## Summary table

| Page              | Path         | Main data source                    | Main actions                                      |
|-------------------|-------------|-------------------------------------|---------------------------------------------------|
| Dashboard         | `/`         | Analytics + Planning + Operations   | View KPIs, charts, search container, see live feed |
| Operations        | `/operations` | Operations (vessels, yard-slots)  | Gate in/out, assign to vessel, move container     |
| Container Management | `/containers` | Operations (search)              | Search container, view status and movements       |
| Vessel Schedule   | `/vessels`  | Planning                            | Create schedule, assign/unassign containers       |
| Yard Slots        | `/yard`     | Analytics + Operations              | View occupancy + clickable slot grid              |
| Recent Operations | `/activity` | Analytics (dashboard 7 days)       | View derived activity summary                     |
| Movement History  | `/movements` | Operations (search + list)       | Search by container; list all movements (filters, export CSV) |
| Client Management | `/clients`  | Operations (clients CRUD)          | Add, edit, delete clients (linked to containers)   |
| Rapports / Reports | `/reports` | Operations + Analytics              | PDF report by period, CSV export (movements, clients, vessels) |

---

## Authentication and real-time updates

- **Login/Register** (header): **auth-service** via gateway (`POST /api/auth/login`, `POST /api/auth/register`). The returned JWT is stored and sent as `Authorization: Bearer <token>` on API requests.  
- **SSE (live activity):** The app connects to `GET /api/operations/events/stream?token=<JWT>`. The gateway forwards the token so the stream is authenticated. When operations (gate-in, gate-out, move, assign) occur, the backend pushes events and the dashboard updates KPIs and the live feed.

If you need more detail on a specific page or API, say which one and we can go step by step.
