# Port Logistics dashboard — demonstration script (for your teacher)

Use this as a **spoken guide** during a live demo. The *Suggested wording* lines are examples of what you can say out loud; you can shorten them.

**Other docs:** [DASHBOARD-GUIDE.md](./DASHBOARD-GUIDE.md) (complete guide), [DASHBOARD-NEW-PAGES-AND-ROUTING.md](./DASHBOARD-NEW-PAGES-AND-ROUTING.md) (routes & short explanations).

---

## 0. Before you start (tell the teacher)

*Suggested wording:*  
“Today I will demonstrate the **web dashboard** of our **port terminal logistics** project. It connects to a **Spring Boot** backend and **MySQL**. The idea is to show how **three roles**—**administrator**, **port agent**, and **external client**—see different screens for the same real-world problem: tracking **containers**, the **yard**, and **vessels**.”

**Checklist:** backend running (e.g. `docker-compose up`), dashboard running (`cd dashboard && npm run dev`), browser on **http://localhost:5173**, optional seed data loaded so tables and charts are not empty.

---

## 1. Introduction — layout everyone shares

*Suggested wording:*  
“On the **left** is the **navigation menu**. On the **top right** we have **language** (for example French), **dark mode**, **login**, and once we are connected, **notifications** with a small **badge** if there are unread messages. The **main area** is the page we selected.”

**Optional:** press **Ctrl+K** (or **Cmd+K** on Mac) and say: “This **command bar** lets power users jump to a page quickly without scrolling the menu.”

---

## 2. Demo as administrator (about 8–12 minutes)

Log in as **admin** (password from your seed, often `password`).

### 2.1 Tableau de bord / Dashboard (`/`)

*Suggested wording:*  
“I open **Tableau de bord**. This is the **operational overview** of the whole terminal—not user administration. Here we see **KPIs**: how many containers are inside, **yard occupancy**, **dwell time**, **throughput** charts, a **search** for one container, a **live activity** feed, and a summary of **vessel schedules** and **statistics by client**. So this screen answers: *what is happening at the port right now?*”

**Tip:** Scroll slowly so the teacher can see charts and the live feed.

### 2.2 Gouvernance admin / Admin governance (`/admin-governance`)

*Suggested wording:*  
“Now I open **Admin governance**. This is **different** from the dashboard: same application, but this page is for **governance**. For example I can **approve** a user who registered and is still **pending**; I can check **client–user mapping** if an account is not linked correctly to a shipping company; I can read the **role change audit** to see who changed roles; I can see **cross-terminal** KPIs and **throughput** tables; and I can **export CSV** in some sections.”

### 2.3 Policy controls (section inside Admin governance)

*Suggested wording:*  
“In **Policy controls**, we configure **business rules** for monitoring—for example a **maximum dwell time in hours** for containers in the yard. If a box stays too long, the system can surface that elsewhere. I change a value and click **Save policy controls**; the message confirms the backend stored it. This is **not** where we change passwords—that is **user management**.”

### 2.4 File d’opérations / Agent queue (`/agent-queue`)

*Suggested wording:*  
“This is the **operations queue** for **agents** and **admins**. While the dashboard gives a **global picture**, here we have a **work list**: things that are **blocked**, **overdue**, or need a **fix**—for example **slot conflicts** or **missing client links**. We can also use **bulk** actions when the API supports them. So: dashboard = monitor; queue = **act**.”

### 2.5 Notifications (`/notifications`)

*Suggested wording:*  
“I click the **bell** or open **Notifications**. Here are **system messages**—for example when a yard slot becomes **blocked** or **maintenance**. The number on the bell is **unread** count. I can mark messages as read so the team knows what was handled.”

### 2.6 Rapports / Reports — staff (`/reports`)

*Suggested wording:*  
“Under **Reports**, an **agent** or **admin** downloads data for the **entire terminal**: movements, clients, vessels, and a **PDF** for a chosen period. This is **not** the same as the client’s reports—we will show that after.”

### 2.7 Optional: Opérations, Conteneurs, Parc (quick)

*Suggested wording:*  
“I can briefly show **Operations** for **gate in / gate out** and moves, **Container management** for search and history, and **Yard** as a **grid** of slots. These are the classic terminal screens.”

### 2.8 Log out

Log out before switching to the client so the teacher sees a **clean role change**.

---

## 3. Demo as external client (about 5–7 minutes)

Log in as **client1** (or another **CLIENT** user from your seed).

### 3.1 Automatic redirect

*Suggested wording:*  
“If I try the **root** address while logged in as a client, the app sends me to **Client home**, not the staff dashboard. **Clients** must not see the whole terminal’s confidential view.”

### 3.2 Client home (`/client-home`)

*Suggested wording:*  
“This is the **client portal home**: indicators and recent activity **only for our company**, plus **alerts** that concern **our** containers.”

### 3.3 Client container detail (`/client-container-detail`)

*Suggested wording:*  
“Here the client types a **container number** that belongs to them. We see **status**, **slot**, **vessel** if relevant, and a **timeline** of movements. If the number belongs to **another** client, the system must **not** show it—this is **data isolation**.”

### 3.4 Client requests (`/client-requests`)

*Suggested wording:*  
“The client can **submit a request** to the terminal—for example a service or document—and follow **status** and **history** without calling by phone.”

### 3.5 Client reports (`/client-reports`)

*Suggested wording:*  
“Unlike staff **Reports**, this export is **scoped**: only **our** containers and movements, for the client’s own **audit** or **internal reporting**.”

### 3.6 Notifications, Yard, Movements (client)

*Suggested wording:*  
“The client also has **Notifications**, **Yard**, and **Movements** in the menu, but the **API** filters everything to **their** client account. That is the same security idea as for container search.”

Log out.

---

## 4. Optional: demo as agent (2–3 minutes)

Log in as **agent1**.

*Suggested wording:*  
“An **agent** has almost the same menu as an **admin**, but **without** **User management** and **without** **Admin governance**. Their main daily tools are **Dashboard**, **Operations**, and especially the **operations queue** to clear problems.”

---

## 5. Closing (1 minute)

*Suggested wording:*  
“To summarize: we have **one React frontend** and **role-based** menus. **Staff** use the **dashboard** to monitor and **governance** to administer users and policies; **agents** work operations and the **queue**; **clients** use a **separate portal** with **strict data scope**. The backend is **microservices** behind an **API gateway**, with **real-time** updates for the live feed.”

Invite questions.

---

## 6. If the teacher asks…

| Question | Short answer you can give |
|----------|---------------------------|
| Why two different “home” ideas? | Staff **monitor** at `/`; clients are redirected to **`/client-home`** for **isolation**. |
| Dashboard vs Admin governance? | **Dashboard** = terminal operations KPIs; **Governance** = users, mapping, audit, **policies**. |
| How is security enforced? | **JWT** role in the gateway/auth service; operations APIs **scope** data by **client id** for clients. |
| What technologies? | **React**, **Vite**, **Material UI**; backend **Java / Spring Boot**; **MySQL**; optional **SSE** for live updates. |

---

*Good luck with your demonstration.*
