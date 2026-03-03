# Port Operations — Monitoring Dashboard

React dashboard for terminal KPIs, throughput, vessel schedule, and container tracking. Uses **Material UI** and an **industrial monitoring** theme (dark background, orange/cyan accents, monospace figures).

## Run

1. Ensure the backend is up (gateway on 8080, analytics and planning services registered).
2. From this directory:

```bash
npm install
npm run dev
```

Open http://localhost:5173. The app proxies `/api` to `http://localhost:8080` (gateway).

## Build

```bash
npm run build
```

Static output in `dist/`. For production, set the API base URL (e.g. via env `VITE_API_BASE`) if not using the same host.

## Features

- **KPI cards**: Containers in terminal, yard occupancy %, average dwell time (from analytics-service).
- **Throughput chart**: Daily TEU in/out (bar chart, last 14 days).
- **Vessel schedule table**: Planned arrival/departure, load %, TEU assigned (from planning-service).
- **Container tracking**: Search by container number; shows status, slot, and recent movements (from operations-service).
