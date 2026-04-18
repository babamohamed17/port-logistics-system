# Phase 3 Runbook (Production-Readiness Closure)

This runbook is the final operator checklist to run, verify, and present the platform safely.

## 1) Start and seed

```powershell
docker compose up -d --build
Get-Content docker/seed-auth.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_auth
Get-Content docker/create-client.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
Get-Content docker/seed-data.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
Get-Content docker/seed-planning.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_planning
Get-Content docker/create-eta-source-columns.sql | docker exec -i port-logistics-mysql mysql -uroot -proot port_logistics_operations
```

## 2) Gate checks (must pass)

### Functional smoke

```powershell
powershell -ExecutionPolicy Bypass -File .\docs\phase2-e2e-smoke.ps1
```

### Security/observability correlation

```powershell
powershell -ExecutionPolicy Bypass -File .\docs\verify-request-id.ps1
```

### Negative regression (domain invariants + access control)

```powershell
powershell -ExecutionPolicy Bypass -File .\docs\phase2-negative-regression.ps1
```

## 3) CI quality gates

- Java modules compile and test in CI.
- AI ETA microservice tests run in CI (`pytest`).
- Dashboard production build runs in CI.

Workflow file: `.github/workflows/quality-gates.yml`.

## 4) Demo sequence (5-7 minutes)

1. Show architecture and service health.
2. Run `phase2-e2e-smoke.ps1` and highlight:
   - planning ETA source = `SCHEDULE_TRIGGER`
   - assignment fallback does not override source priority
   - analytics `dataStatus` is explicit
3. Run `verify-request-id.ps1` to prove traceability.
4. Run `phase2-negative-regression.ps1` to prove safety constraints.

## 5) Rollback strategy

1. Revert to previous container image tags/commit.
2. Keep DB migration columns (`last_eta_source`) in place (nullable, backward compatible).
3. Re-run smoke script after rollback to confirm service behavior.

## 6) Exit criteria

- All three scripts pass.
- `docker ps` shows all core containers healthy.
- CI workflow is green on `main`.
- Release notes are attached: `docs/RELEASE-NOTES-PHASE2.md`.
