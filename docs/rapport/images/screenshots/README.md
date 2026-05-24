# Captures d'écran — section 6.5 « Interfaces graphiques »

**Emplacement dans le rapport :** `docs/rapport/chapitre06-implementation.tex` → section *Interfaces graphiques*  
**Dossier des PNG :** `docs/rapport/images/screenshots/` (chemin LaTeX : `rapport/images/screenshots/`)

## Structure du rapport

```
Chapitre 6 — Implémentation et Interfaces
└── Section 6.5 — Interfaces graphiques
    ├── Tableau index (tab:screenshots-index)
    ├── 6.5.1 Interface administrateur  → 12 captures
    ├── 6.5.2 Interface agent             → texte seul (pas de PNG)
    └── 6.5.3 Interface client            → 3 captures
```

## Liste des 15 fichiers à fournir

### ADMIN (`admin` / `password`)

| Fichier | Route | Menu |
|---------|-------|------|
| `admin-dashboard.png` | `/` | Tableau de bord |
| `admin-operations.png` | `/operations` | Opérations |
| `admin-containers.png` | `/containers` | Gestion des conteneurs |
| `admin-vessel-schedule.png` | `/vessels` | Plan des navires |
| `admin-vessel-management.png` | `/vessel-management` | Gestion des navires |
| `admin-yard.png` | `/yard` | Emplacements de parc |
| `admin-movements.png` | `/movements` | Historique des mouvements |
| `admin-clients.png` | `/clients` | Gestion des clients |
| `admin-reports.png` | `/reports` | Rapports |
| `admin-operations-queue.png` | `/agent-queue` | File des opérations |
| `admin-governance.png` | `/admin-governance` | Gouvernance admin |
| `admin-user-management.png` | `/user-management` | Gestion des utilisateurs |

### CLIENT (`client1` / `password`)

| Fichier | Route | Notes |
|---------|-------|--------|
| `client-yard.png` | `/yard` | Données filtrées client |
| `client-container-detail.png` | `/client-container-detail` | Rechercher `MSCU1234567` avant capture |
| `client-requests.png` | `/client-requests` | Liste / formulaire visible |

### AGENT

Pas de captures : même application que l'admin, sans *Gouvernance admin* ni *Gestion des utilisateurs*.

## Génération automatique (Playwright)

```powershell
# Racine du dépôt — Docker Desktop doit être démarré
docker compose up -d

cd dashboard
npm run dev   # http://localhost:5173

$env:E2E_ADMIN_USER='admin'; $env:E2E_ADMIN_PASS='password'
$env:E2E_CLIENT_USER='client1'; $env:E2E_CLIENT_PASS='password'
npm run capture:report-screenshots
```

Script : `dashboard/e2e/capture-report-screenshots.spec.ts`

## Overleaf

Zip à inclure :

- `Port_Logistics_Rapport.tex`
- dossier `rapport/` (dont `rapport/images/screenshots/*.png`)

Main document : **Port_Logistics_Rapport.tex**

## Pages non requises pour le rapport actuel

`/activity`, `/notifications`, `/client-home`, `/client-reports`, page de login — optionnel si vous étendez le chapitre 6.
