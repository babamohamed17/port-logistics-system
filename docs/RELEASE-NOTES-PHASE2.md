# Phase 2 Release Notes (Security + Domain Quality)

Date: 2026-04-14

## What changed

- Enforced JWT trust boundaries in `operations-service`, `planning-service`, and `analytics-service` using service-side identity filters.
- Hardened domain invariants:
  - strict container lifecycle transitions in operations
  - schedule timeline validation (`plannedArrival < plannedDeparture`)
  - capacity safety (`teuCapacity >= assigned TEU`)
  - voyage uniqueness (`imoNumber + voyageNumber`)
- Promoted schedule-driven ETA as source of truth:
  - planning schedule create/update triggers ETA snapshot
  - assignment ETA in operations is fallback only
  - priority rule preserved (`SCHEDULE_TRIGGER` over `ASSIGNMENT_FALLBACK`)
- Improved observability semantics:
  - analytics dashboard now returns `dataStatus` (`OK`, `NO_DATA`, `DEGRADED`) and `dataMessage`
  - ETA responses include metadata (`etaSource`, `etaPredictedAt`, `etaModelVersion`)
- Removed read-path side effects by moving delayed-notification generation to a scheduler.
- Runtime reliability fixes:
  - planning docker env now includes `AI_ETA_BASE_URL`
  - `EtaPredictionService` constructor is explicitly wired for Spring startup stability

## Migration needed

Run this idempotent SQL migration on the operations database to support ETA source tracking:

```powershell
Get-Content docker/create-eta-source-columns.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
```

If you already run with `spring.jpa.hibernate.ddl-auto=update` and columns exist, this migration is safe to re-run.

## Validation checklist (post-deploy)

- `POST /api/planning/vessel-schedules` returns ETA fields with `etaSource=SCHEDULE_TRIGGER`
- assignment flow does not overwrite schedule ETA source priority
- `GET /api/analytics/dashboard` returns populated `dataStatus` and `dataMessage`
- services start cleanly in Docker (`planning-service`, `operations-service`)

## Quick rollback note

- Revert application images to previous tag/commit.
- Keep DB schema changes (added nullable columns) because they are backward-compatible.
