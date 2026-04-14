# Port Logistics Dashboard — Complete Guide

This guide is for **anyone receiving or using this project** and explains the system from scratch: what it is, how to run it, and **what every page does**.

---

## 1. What is this project?

**Port Logistics** is a **terminal management system** for a port. It helps:

- **Track containers** (where they are, when they entered or left, which ship they go on).
- **Manage the yard** (storage slots where containers sit).
- **Plan vessel (ship) schedules** and assign containers to ships for loading.
- **Manage clients** (shipping lines, trucking companies) linked to containers.
- **View statistics** (how many containers, yard occupancy, movements over time).
- **Manage users** (admins can add agents and clients, approve registrations, edit or delete accounts).

The system has:

- A **backend** (Java microservices + MySQL) that stores data and runs the logic.
- A **web dashboard** (React) that you open in a browser to view data and perform actions.

**You must log in** to use the dashboard. Data is loaded from the backend; without the backend running, the dashboard cannot show real data.

---

## 2. Quick start (for someone who has never run it)

### Step 1 — Start the backend

From the project root folder, run:

```bash
docker-compose up --build
```

Wait until all services are up (about 1–2 minutes). You will see MySQL, Eureka, API Gateway, and the application services (auth, operations, planning, analytics) in the logs.

### Step 2 — Load sample data (optional but recommended)

Open a **new** terminal, go to the project root, and run these four commands (PowerShell on Windows):

```powershell
Get-Content docker/seed-auth.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_auth
Get-Content docker/create-client.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
Get-Content docker/seed-data.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
Get-Content docker/seed-planning.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_planning
```

This creates **users** and **sample data** (clients, containers, vessels, movements, schedules) so every page has something to show.

### Step 3 — Start the dashboard

In a **new** terminal:

```bash
cd dashboard
npm install
npm run dev
```

Then open in your browser: **http://localhost:5173**

### Step 4 — Log in

After the seeds, you can log in with:

| Username | Password | Role     |
|----------|----------|----------|
| admin    | password | Admin    |
| agent1   | password | Agent    |
| client1  | password | Client   |

Use **admin** to see all pages, including User Management.

---

## 3. Roles: who can see and do what?

| Role    | Who is it for?        | What they see / can do |
|---------|------------------------|-------------------------|
| **Admin**  | Port administrator     | Full staff sidebar: KPI **Dashboard** (`/`), **Agent queue**, **Admin governance**, operations, yard, reports, **User Management**, etc. Can **add, edit, delete, and approve users**. |
| **Agent**  | Port operator          | Same staff sidebar as Admin **except** **User Management** and **Admin governance**. Can run operations, queue work, vessels, clients, reports. |
| **Client** | External client (e.g. shipping line) | **Client portal only** (scoped sidebar): **Client home**, container detail search, **My reports**, **Requests**, plus shared read views **Yard**, **Movements**, **Notifications**. Opening `/` while logged in redirects to **`/client-home`**. Clients do **not** see the staff KPI dashboard, Operations, Client Management, Vessel Management, or staff Reports. |

- **User Management** (`/user-management`) and **Admin governance** (`/admin-governance`) appear **only for Admin**.
- **Agent operations queue** (`/agent-queue`) appears for **Admin and Agent**.
- **Tableau de bord / Dashboard** in the sidebar for staff (Admin, Agent) opens the **KPI overview** at **`/`** — not the same page as **Admin governance**.

---

## 4. Layout (same on every page)

- **Left sidebar**  
  List of pages. Click a name to open that page. The list depends on your role (see above). The item highlighted as selected matches the **URL path** (e.g. **Dashboard** is only selected on **`/`**, **Admin governance** only on **`/admin-governance`**).

- **Top header**  
  - **Command bar** (toolbar icon or **Ctrl+K** / **Cmd+K**): quick jump to common pages (and “mark all notifications read” when available).  
  - **Notifications** (bell): opens the notifications page; badge shows unread count.  
  - **Theme**: switch between light and dark mode.  
  - **Language**: EN (English), FR (French), العربية (Arabic; layout becomes right-to-left).  
  - **Login / Register / Logout**: sign in, create an account (pending approval), or sign out.

- **Main area**  
  The current page: title, short description, then content (tables, forms, charts, etc.).

### After login (landing URL)

- If you log in while the app is on **`/`**, **Admin** and **Agent** may be taken to their **role home** (e.g. admin governance or agent queue) once; use the sidebar **Dashboard** / **Tableau de bord** anytime to open the **KPI dashboard** at **`/`**.  
- **Clients** who open **`/`** are always redirected to **`/client-home`**.

---

## 5. Every page, one by one

### Page 1 — Dashboard (staff KPI home)

**Path:** `/`  
**Sidebar:** “Dashboard” or “Tableau de bord” (shown for **Admin** and **Agent**; not in the **Client** menu).  
**Who can use this URL:** **Admin** and **Agent** see this page at **`/`**. **Clients** are redirected from **`/`** to **`/client-home`** (see client portal pages below).

**What it is:**  
The **terminal-wide** overview for staff: key numbers (KPIs), charts, container search, live activity, vessel schedule summary, and stats by client. This is **not** the same screen as **Admin governance** (`/admin-governance`).

**What you see:**

- **KPI cards** (top): containers inside the terminal (count + TEU), yard occupancy %, average dwell time.  
  *TEU = “twenty-foot equivalent unit” (one 20 ft container = 1 TEU; one 40 ft = 2 TEU).*
- **Throughput chart**: TEU in and out per day (last 30 days).
- **Vessel load chart**: how much TEU is loaded per vessel.
- **Container search**: type a container number and search to see its status, current slot, and movement history.
- **Live activity feed**: last operations (gate-in, gate-out, move, assign) in real time.
- **Vessel schedule table**: list of vessel schedules with load % and TEU (no assign/unassign here; that’s on the Vessel Schedule page).
- **Stats by client**: table of clients with container count and TEU per client.

**What you can do:**  
View everything; use container search; no forms to submit on this page.

---

### Page 2 — Agent operations queue

**Path:** `/agent-queue`  
**Sidebar:** “Agent queue” (or equivalent translation)  
**Who can see it:** **Admin**, **Agent**. **Not** Client.

**What it is:**  
Operational worklist: failed/blocked movements, overdue containers, bulk actions (e.g. assign vessel), and exception-resolution helpers where implemented.

**What you can do:**  
Review queues, run suggested fixes or assignments according to your permissions and API availability.

---

### Page 3 — Admin governance

**Path:** `/admin-governance`  
**Sidebar:** “Admin governance” / “Gouvernance admin”  
**Who can see it:** **Admin only.**

**What it is:**  
Governance and oversight: pending user approvals, client–user mapping checks, role-change audit, cross-terminal KPIs / throughput views, yard policy controls, exports, etc.

**What you can do:**  
Approve users, inspect mappings, review audit history, adjust policies, export CSV where offered.

---

### Page 4 — Notifications

**Path:** `/notifications`  
**Sidebar:** “Notifications”  
**Who can see it:** **Admin**, **Agent**, **Client** (clients have this route in their allowed list).

**What it is:**  
List of in-app notifications (e.g. slot blocked, operational alerts). Unread count appears on the header bell.

**What you can do:**  
Read notifications; mark read / mark all read as provided by the UI.

---

### Client portal pages (Client role)

These replace the staff dashboard for day-to-day client use. Paths are under the same app; the sidebar only shows the allowed items.

| Page | Path | Purpose (typical) |
|------|------|-------------------|
| **Client home** | `/client-home` | Scoped KPIs, recent movements, alerts for the logged-in client’s operations account. |
| **Client container detail** | `/client-container-detail` | Look up a container by number: timeline, slot, vessel, status (client-scoped data). |
| **Client reports** | `/client-reports` | Client-only exports (e.g. CSV/PDF) for their containers. |
| **Client requests** | `/client-requests` | Create and track requests (e.g. service requests) with status history. |

Clients can also open **Yard** (`/yard`), **Movement history** (`/movements`), and **Notifications** (`/notifications`) where the API enforces **strict isolation** to their linked client.

---

### Page 5 — Operations

**Path:** `/operations`  
**Sidebar:** “Operations” / “Opérations”  
**Who can see it:** Admin, Agent. **Not** Client.

**What it is:**  
Forms to record what happens to containers: enter terminal, leave terminal, assign to a vessel, or move between yard and vessel.

**What you see:**  
Four forms (cards):

1. **Gate In** — A container **enters** the terminal. You enter: container number, size (20/40 ft), type (e.g. DRY), optional client, optional yard slot. Submit to register the container and optionally place it in a slot.
2. **Gate Out** — A container **leaves** the terminal. You enter the container number and submit.
3. **Assign to vessel** — Link a container (in the yard) to a vessel for **loading or discharge**. You choose container, vessel, and type (LOAD or DISCHARGE).
4. **Move container** — Perform a move: **RELOCATE** (yard → yard), **LOAD** (yard → vessel), or **DISCHARGE** (vessel → yard). You choose container, type, and slots/vessel.

**What you can do:**  
Fill and submit any of these forms. Successful actions update the database and appear in the live activity feed and KPI charts.

---

### Page 6 — Container Management

**Path:** `/containers`  
**Sidebar:** “Container Management” / “Gestion des conteneurs”  
**Who can see it:** **Admin**, **Agent**. (Clients use **Client container detail** instead.)

**What it is:**  
A dedicated page to **search for a container** by number and see its details and full movement history.

**What you see:**  
A search box and, after search, the container’s status, current yard slot, dates (received, gated out), and a **table of all movements** for that container (type, status, from/to slot, completed time). You can also **edit** or **delete** the container from the result (if your role allows).

**What you can do:**  
Type a container number, click Search, then view (and optionally edit/delete) the container.

---

### Page 7 — Vessel Schedule

**Path:** `/vessels`  
**Sidebar:** “Vessel Schedule” / “Plan des navires”  
**Who can see it:** **Admin**, **Agent**.

**What it is:**  
Manage **vessel schedules** (planned arrival/departure, TEU capacity) and **assign or unassign containers** to a schedule (for loading).

**What you see:**  
- A button to **create a new schedule** (vessel name, IMO, voyage, arrival/departure dates, TEU capacity, optional berth).  
- A **table** of schedules with: vessel, voyage, arrival, departure, **load %**, TEU (assigned/capacity), and **Actions** (Assign, Unassign).

**What you can do:**  
- **Create schedule**: open the dialog, fill the form, save.  
- **Assign**: choose a schedule, click Assign, enter container number and size; the container is linked to that schedule and load % updates.  
- **Unassign**: from a schedule’s actions, open the list of assigned containers and click Unassign for one.

---

### Page 8 — Vessel Management

**Path:** `/vessel-management`  
**Sidebar:** “Vessel Management” / “Gestion des navires”  
**Who can see it:** Admin, Agent. **Not** Client.

**What it is:**  
Add, edit, and delete **vessels** (ships) used in operations. These vessels appear in dropdowns on the Operations page (e.g. “Assign to vessel”, “Move container”).

**What you see:**  
A table of vessels (name, IMO, voyage, status, etc.) and buttons to **Add vessel** or **Edit** / **Delete** each row.

**What you can do:**  
Create new vessels, change vessel data, or remove vessels (if they have no assignments or movements).

---

### Page 9 — Yard Slots

**Path:** `/yard`  
**Sidebar:** “Yard Slots” / “Emplacements de parc”  
**Who can see it:** **Admin**, **Agent**, **Client** (client view is scoped to their data where the API enforces it).

**What it is:**  
A **visual map of the yard**: each cell is a slot. Colors show FREE (green), OCCUPIED (orange), or BLOCKED/MAINTENANCE (red).

**What you see:**  
- A small **occupancy summary** (e.g. “X occupied / Y total slots”).  
- A **grid**: click a cell to open a dialog with slot code, zone, stack, status, and (if occupied) container number, size, type.

**What you can do:**  
Only view and click for details; no create/delete of slots from this page.

---

### Page 10 — Recent Operations

**Path:** `/activity`  
**Sidebar:** “Recent Operations” / “Opérations récentes”  
**Who can see it:** **Admin**, **Agent**.

**What it is:**  
A **summary of recent activity** built from analytics: how many containers in the terminal, yard occupancy, last days’ throughput (TEU in/out), and vessel load info.

**What you see:**  
A list of summary lines (e.g. “X containers in terminal”, “Yard occupancy Z%”, “Throughput date: TEU in/out”, “Vessel — TEU loaded”). If there is no data, a message explains that gate-in, gate-out, or load operations will produce activity.

**What you can do:**  
View only. For **live** operation-by-operation events, use the **Live activity** block on the **Dashboard** page.

---

### Page 11 — Movement History

**Path:** `/movements`  
**Sidebar:** “Movement History” / “Historique des mouvements”  
**Who can see it:** **Admin**, **Agent**, **Client** (client lists are scoped to their account).

**What it is:**  
Two ways to look at **movements** (every time a container is gated in/out, moved, or loaded/discharged).

**What you see:**  
1. **Search by container** — Input a container number and search. Result: that container’s details and a table of **all its movements**.  
2. **All movements (terminal)** — Set filters (from date, to date, type: Gate In, Gate Out, Load, Discharge, Relocate, or All). A **paginated table** of all movements in the terminal. Button to **Export CSV** for the current result.

**What you can do:**  
Search by container; filter and browse all movements; export CSV.

---

### Page 12 — Client Management

**Path:** `/clients`  
**Sidebar:** “Client Management” / “Gestion des clients”  
**Who can see it:** Admin, Agent. **Not** Client.

**What it is:**  
Manage **clients** (companies: shipping lines, trucking, B2B). Clients can be linked to containers (e.g. when gate-in or when editing a container).

**What you see:**  
- **Add client** button.  
- **Table** of clients: name, type, contact, status (Active/Inactive), and **Actions** (Edit, Delete).  
- **Pagination** at the bottom.

**What you can do:**  
Add a client (name, type, contact, status); edit or delete existing clients. You cannot delete a client that still has containers linked; reassign or remove those first.

---

### Page 13 — Reports

**Path:** `/reports`  
**Sidebar:** “Reports” / “Rapports”  
**Who can see it:** **Admin**, **Agent**. (Clients use **`/client-reports`**.)

**What it is:**  
**Export data** (CSV) and **generate a PDF report** for a chosen period.

**What you see:**  
- **Period**: “From” and “To” date (for filtering movements and the PDF).  
- **Data export (CSV)**: buttons to download  
  - Movements (in the selected period),  
  - Clients list,  
  - Vessels list.  
- **PDF report**: button to generate a PDF with title, period, generation date, **KPI summary** (containers in terminal, yard occupancy, average dwell time), and a **table of movements** in the period.

**What you can do:**  
Set dates, then export CSV (movements, clients, vessels) or generate the PDF. Exports run in the browser using the data from the APIs.

---

### Page 14 — User Management

**Path:** `/user-management`  
**Sidebar:** “User Management” / “Gestion des utilisateurs”  
**Who can see it:** **Admin only.** Other roles do not see this item.

**What it is:**  
Manage **user accounts**: list all users, approve pending registrations, **add** new users (admin, agent, or client), **edit** (change role or reset password), and **delete** users.

**What you see:**  
- **Add user** button (top right).  
- **Table** of users: username, role (Administrator, Port agent, Client), status (Approved / Pending), and **Actions**: **Edit**, **Approve** (only for Pending), **Delete** (not for your own account).

**What you can do:**  
- **Add user**: open the dialog, enter username, password, role (Admin, Agent, or Client). The new user is **approved immediately** and can log in.  
- **Approve**: for users who registered via the public **Register** (they start as Pending), click Approve so they can log in.  
- **Edit**: change a user’s role or set a new password (leave password blank to keep the current one). Username cannot be changed.  
- **Delete**: remove a user (you cannot delete your own account).

**Two ways to create accounts:**  
1. **Register** (header): anyone can register as Agent or Client; the account is **pending** until an admin approves it in User Management.  
2. **User Management → Add user**: only Admin; the new user is **approved immediately** and can log in right away.

---

## 6. Summary table (all pages)

| #  | Page                    | Path                    | Who can see        | Main purpose |
|----|-------------------------|-------------------------|--------------------|--------------|
| 1  | Dashboard (staff KPI) | `/`                     | Admin, Agent       | KPIs, charts, container search, live feed, vessel summary, client stats |
| 2  | Agent operations queue  | `/agent-queue`          | Admin, Agent       | Queues, bulk actions, exception handling |
| 3  | Admin governance        | `/admin-governance`     | **Admin only**     | Approvals, mapping audit, policies, cross-terminal views |
| 4  | Notifications           | `/notifications`        | Admin, Agent, Client | In-app alerts; unread badge in header |
| 5  | Operations              | `/operations`           | Admin, Agent       | Gate in/out, assign to vessel, move container |
| 6  | Container Management    | `/containers`           | Admin, Agent       | Search container, view/edit/delete, movement history |
| 7  | Vessel Schedule         | `/vessels`              | Admin, Agent       | Create schedules, assign/unassign containers to schedules |
| 8  | Vessel Management       | `/vessel-management`    | Admin, Agent       | Add, edit, delete vessels (used in Operations) |
| 9  | Yard Slots              | `/yard`                 | Admin, Agent, Client | View yard grid and slot details (client-scoped where enforced) |
| 10 | Recent Operations       | `/activity`             | Admin, Agent       | Summary of recent activity (analytics) |
| 11 | Movement History       | `/movements`            | Admin, Agent, Client | Search / list movements; export CSV (staff); client-scoped for Client |
| 12 | Client Management       | `/clients`              | Admin, Agent       | Add, edit, delete clients (linked to containers) |
| 13 | Reports (staff)         | `/reports`              | Admin, Agent       | Export CSV; PDF report (terminal-wide) |
| 14 | User Management         | `/user-management`      | **Admin only**     | List users; add, edit, approve, delete accounts |
| —  | Client home             | `/client-home`          | **Client**         | Client dashboard; `/` redirects here for Client |
| —  | Client container detail | `/client-container-detail` | **Client**      | Container lookup and timeline (scoped) |
| —  | Client reports          | `/client-reports`       | **Client**         | Client-only exports |
| —  | Client requests         | `/client-requests`      | **Client**         | Create and track requests |

**Note:** Clients do **not** use the staff **Container / Vessel / Operations / Reports** pages in the sidebar; their experience is the **Client** rows above plus **Yard**, **Movements**, and **Notifications** where the API scopes data to their account.

---

## 7. Technical details (for developers)

- **Backend**: Java 17, Spring Boot, microservices (auth, operations, planning, analytics), MySQL, API Gateway, Eureka.  
- **Dashboard**: React, Vite, Material UI, i18n (EN/FR/AR).  
- **APIs**: All requests go through the gateway at `http://localhost:8080`. Login/register use `POST /api/auth/login` and `POST /api/auth/register`; other endpoints are under `/api/operations`, `/api/planning`, `/api/analytics`.  
- **Real-time**: The dashboard subscribes to Server-Sent Events from `GET /api/operations/events/stream` so the live activity feed and KPI/chart refreshes happen when operations occur.

For **all commands** (build, run, seed, check), see **docs/COMMANDS.md**.  
For **architecture and APIs**, see **README.md** and **docs/ARCHITECTURE.md**.
