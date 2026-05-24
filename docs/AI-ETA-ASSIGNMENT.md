# AI ETA assignment — report (closed loop)

This document summarizes the **dataset**, **model**, **metrics**, **API paths**, **tests**, **units**, and **demo scenarios** for the port logistics AI ETA feature.

---

## 1. Dataset rules (`ai-eta-service`)

- **Source**: `scripts/generate_dataset.py` produces `data/eta_dataset.csv` (default 1500 rows, seed 42).
- **Features**:
  - `distance_km`: uniform **80–2500** km.
  - `speed_kmh`: uniform **12–45** km/h.
  - `weather`: `calm` | `windy` | `storm` with weights **0.5 / 0.35 / 0.15**.
  - `traffic`: `low` | `medium` | `high` with weights **0.45 / 0.35 / 0.2**.
- **Target** `eta_hours`:
  - Base: `distance / speed`.
  - Multipliers: weather **1.0 / 1.1 / 1.3**; traffic **1.0 / 1.1 / 1.2**.
  - Gaussian noise **σ = 0.45**, then clamp **≥ 0.1**, rounded to 3 decimals.

---

## 2. Model

- **Algorithm**: **Random Forest regressor** (`sklearn.ensemble.RandomForestRegressor`).
- **Training**: `scripts/train_model.py` — `ColumnTransformer` with numeric passthrough + **OneHotEncoder** for `weather` and `traffic`; **300 trees**, **max_depth 18**, `random_state` aligned with dataset seed.
- **Artifact**: `model/eta_model.pkl` (joblib pipeline).

---

## 3. Metrics (`ai-eta-service/model/training_metrics.json`)

| Metric | Value |
|--------|--------|
| MAE | 3.20778095 |
| RMSE | 5.92789343 |
| R² | 0.98087710 |
| Train rows | 1200 |
| Test rows | 300 |

---

## 4. Units (for Q&A)

- **Predicted ETA**: **hours** (not minutes or days unless you convert explicitly).
- **Confidence**: **0–1** (model agreement / proxy confidence; **not** a percentage — do not label it as “%”).

---

## 5. API paths

| Layer | Method | URL | Auth |
|-------|--------|-----|------|
| AI service (direct) | POST | `http://localhost:8090/predict-eta` | None |
| AI health (direct) | GET | `http://localhost:8090/health` | None |
| Gateway → AI | POST | `http://localhost:8080/api/eta/predict-eta` | JWT (see gateway) |
| Gateway → AI health | GET | `http://localhost:8080/api/eta/health` | JWT skipped for this path |
| Operations proxy (recommended for app) | POST | `http://localhost:8080/api/operations/eta/predict-eta` | JWT |

**Request body** (JSON): `{ "distance", "speed", "weather", "traffic" }` — `weather`/`traffic` are lowercase strings matching the enums above.

**Responses**

- Python service returns **snake_case**: `eta_predicted`, `confidence_score`.
- Operations service returns **camelCase** to clients: `etaPredicted`, `confidenceScore` (Jackson).

The Java `EtaPredictionService` maps the Python response using `@JsonProperty("eta_predicted")` and `@JsonProperty("confidence_score")` on the internal DTO so deserialization matches the AI API.

---

## 6. Gateway and operations tests (already run)

- **Gateway + JWT + operations proxy** (PowerShell), example:

```powershell
$login = Invoke-RestMethod -Method Post -Uri "http://localhost:8080/api/auth/login" `
  -ContentType "application/json" -Body (@{username="admin";password="password"} | ConvertTo-Json -Compress)
$token = $login.token
Invoke-RestMethod -Method Post -Uri "http://localhost:8080/api/operations/eta/predict-eta" `
  -Headers @{Authorization="Bearer $token"} -ContentType "application/json" `
  -Body (@{distance=1200;speed=30;weather="calm";traffic="medium"} | ConvertTo-Json -Compress) | ConvertTo-Json -Compress
```

Example result: `{"etaPredicted":43.33,"confidenceScore":0.9053}`.

- **Direct AI** (no auth): `POST http://localhost:8090/predict-eta` → `{"eta_predicted":43.33,"confidence_score":0.9053}`.

- **Latency**: Typical gateway round-trips in local Docker are **well under 2 seconds** for this call; the dashboard widget also shows **response time in milliseconds** after each prediction.

---

## 7. Screenshot / evidence for slides

Paste a **Postman** or **PowerShell** screenshot showing **`eta_predicted`** / **`confidence_score`** (direct AI) or **`etaPredicted`** / **`confidenceScore`** (gateway/operations).

Example bodies you can mirror on slides:

```json
{"etaPredicted":43.33,"confidenceScore":0.9053}
```

```json
{"eta_predicted":43.33,"confidence_score":0.9053}
```

---

## 8. Dashboard UI

The dashboard includes an **AI ETA preview** card (`EtaPredictionWidget`): distance, speed, weather, traffic → predicted ETA and confidence, with unit hints.

---

## 9. Frozen demo scenarios (~2 minutes)

| Story | distance (km) | speed (km/h) | weather | traffic | Note |
|-------|----------------|--------------|---------|---------|------|
| **Baseline** | 1200 | 30 | calm | medium | “Normal” corridor |
| **Stress** | 1200 | 30 | storm | high | Bad weather + congestion |

Use the **Demo** buttons on the dashboard to load these presets, then **Predict ETA**.

---

## 10. Repo / Docker alignment

Ensure the **`@JsonProperty`** fix on `EtaPredictionService`’s nested `AiEtaResponse` is **committed and pushed** so GitHub matches what runs in Docker (otherwise the operations proxy can show “empty prediction” when the AI returns snake_case JSON).
