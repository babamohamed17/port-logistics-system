# Dashboard — new pages & routing (delta)

**Presenting to a teacher?** Use **[DASHBOARD-DEMO-FOR-TEACHER.md](./DASHBOARD-DEMO-FOR-TEACHER.md)** — a step-by-step **demonstration script** with suggested wording for each page.

Short reference for **what was added** beyond the classic terminal pages. For the full walkthrough, see **[DASHBOARD-GUIDE.md](./DASHBOARD-GUIDE.md)**.

---

## Staff: Dashboard vs Admin governance

| Sidebar label (example) | Path | What it is |
|-------------------------|------|------------|
| **Tableau de bord / Dashboard** | `/` | KPI overview (charts, live feed, vessel summary, etc.) |
| **Admin governance** | `/admin-governance` | Approvals, mapping audit, policies, cross-terminal views |

**For example — *Tableau de bord* (`/`):** you land on the **operational picture of the terminal**: how many containers and TEU are inside, yard occupancy, dwell time, throughput charts, a **container search**, the **live activity** stream, and a snapshot of **vessel schedules** and **stats by client**. Use this when you want to **monitor** what is happening at the port, not to approve accounts or change governance rules.

**For example — *Admin governance* (`/admin-governance`):** you work on **who may use the system and how it is configured**. Typical actions: **approve** a user who registered and is still *pending*; **review** users whose auth account is not correctly linked to an operations **client**; read the **role change audit** (who promoted whom); glance at **cross-client** KPIs or throughput tables; and **export** CSV where the page offers it. This page is **only in the sidebar for Admin**.

**For example — *Policy controls* (section on Admin governance):** here you change **business rules the terminal uses for monitoring**, not user passwords. For instance you might set a **max dwell threshold (hours)** so containers sitting too long in the yard surface as exceptions elsewhere; after editing, you **save policy controls** and the UI confirms when the backend accepted the change. Other governance blocks on the same page (approvals, mapping, audit) are separate from this panel.

They are **different URLs** (`/` vs `/admin-governance`). Clicking **Tableau de bord** must open the KPI dashboard, not governance. **Only one** sidebar item should appear selected at a time; selection follows the browser path (`location.pathname`).

---

## New staff pages

| Path | Roles | Purpose |
|------|-------|---------|
| `/agent-queue` | Admin, Agent | Operations queue, bulk actions, exception handling |
| `/admin-governance` | Admin only | Governance UI (approvals, audit, KPIs, policies) |
| `/notifications` | Admin, Agent, Client | In-app notifications; bell badge = unread |

**For example — *Operations queue* (`/agent-queue`):** this is the **agent (and admin) workbench** for things that are stuck or need action. You might see **failed or blocked** operations, **overdue** containers, **suggestions** (e.g. bulk relocate), or **resolution** actions for problems like **slot conflict**, **missing client link**, or **invalid movement state**. Use it when the KPI dashboard tells you *what* is going on globally, but you need a **task list** to clear exceptions. Admins see the same queue and can help when operators are overloaded.

**For example — *Notifications* (`/notifications`), staff:** open this from the sidebar or after clicking the **bell** in the header. You get a **full list** of messages the system generated for you (e.g. yard slot set to **BLOCKED** / **MAINTENANCE**, operational alerts). The **badge** on the bell is the **unread** count; from the page you can mark items read or use **mark all read** when the command bar offers it.

---

## Reports: staff vs client

| Path | Roles | What it is |
|------|-------|------------|
| `/reports` | Admin, Agent | **Terminal-wide** exports (movements, clients, vessels) and **PDF** for a chosen period—**not** visible in the client sidebar. |
| `/client-reports` | Client | **Your company’s** containers only: **CSV / PDF** (or similar) exports scoped by the API to the logged-in client. |

**For example:** an **agent** uses **`/reports`** to pull **all movements** in a date range for the whole terminal. A **client** user uses **`/client-reports`** to download **only their** shipment data for audits or internal reporting.

---

## Client portal (sidebar subset)

Clients are redirected **`/` → `/client-home`** when logged in.

| Path | Purpose |
|------|---------|
| `/client-home` | Client dashboard (scoped KPIs, activity, alerts) |
| `/client-container-detail` | Container lookup & timeline (scoped) |
| `/client-reports` | Client-only exports |
| `/client-requests` | Requests + status history |

**For example — *Client home* (`/client-home`):** after login, this is the client’s **default home**. You see **KPIs and summaries for your client only** (e.g. counts, recent activity, **alerts / exceptions** relevant to your boxes). It is **not** the staff **`/`** dashboard.

**For example — *Client container detail* (`/client-container-detail`):** you enter a **container number** (one that belongs to **your** client). The page shows **status**, **current yard slot** (if any), **vessel** links where applicable, and a **timeline** of movements—**only if** the backend allows that container for your account. If the number is not yours, you should get an error or empty result, not another client’s data.

**For example — *Client requests* (`/client-requests`):** you **create a request** (type and details depend on the form—e.g. inspection, documentation, special handling). The page lists **your** requests with **status** (submitted, in progress, done, etc.) and often a **history** of status changes so you can track the lifecycle without calling the terminal.

**For example — *Client reports* (`/client-reports`):** same idea as staff reports but **narrowed**: buttons or forms produce **exports** (CSV/PDF) that include **only containers and movements your client is allowed to see**.

**For example — *Notifications* (`/notifications`), client:** same route as staff, but the **API filters** messages to **your** client where applicable (e.g. alerts about **your** containers or **your** slots). You still use the **bell** for quick access and unread count.

**Yard** (`/yard`) and **Movements** (`/movements`) in the client menu follow the same **isolation**: only slots and movements relevant to **your** linked client account.

---

## Layout extras

- **Ctrl+K / Cmd+K** — command bar: jump to pages, mark-all-read (when available).
- **After login** on **`/`** — Admin/Agent may be sent once to a role “home” (e.g. governance / queue); use **Dashboard** in the sidebar anytime to open **`/`**.

---

## Full route list (React `App.tsx`)

Index route: **`/`** → `DashboardPage`. Other routes under the same layout include:  
`client-home`, `client-container-detail`, `client-reports`, `client-requests`, `agent-queue`, `admin-governance`, `notifications`, `operations`, `containers`, `vessels`, `vessel-management`, `yard`, `activity`, `movements`, `clients`, `reports`, `user-management`.
