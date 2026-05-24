# AI ETA Prediction Service

Independent Python microservice for vessel ETA prediction using FastAPI + scikit-learn.

## Features

- Generates realistic simulated dataset (`>=1000` rows).
- Trains a regression model (`RandomForestRegressor`).
- Exposes `POST /predict-eta`.
- Optional confidence score in API output.
- Ready for HTTP integration from existing microservices.

## Tech stack

- Python 3.12
- FastAPI
- Pandas
- Scikit-learn

## Project structure

```text
ai-eta-service/
  app/
    main.py
    schemas.py
    model_loader.py
  data/
    eta_dataset.csv
  scripts/
    generate_dataset.py
    train_model.py
  model/
    eta_model.pkl
    training_metrics.json
  tests/
    test_api.py
  requirements.txt
```

## Most important files to explain

If you present this microservice to your company/supervisor, explain these files in this order:

1. `scripts/generate_dataset.py`  
   Dataset generation logic and strict ETA business rules (`distance/speed` + weather/traffic adjustments).

2. `scripts/train_model.py`  
   Training pipeline (`RandomForestRegressor`), preprocessing, model export, and metrics export.

3. `app/main.py`  
   FastAPI runtime entrypoint, `/health` and `/predict-eta` endpoints, and timing middleware.

4. `app/schemas.py`  
   Request/response contract validation (`distance`, `speed`, `weather`, `traffic` → `eta_predicted`, `confidence_score`).

5. `app/model_loader.py`  
   How the trained model is loaded and how predictions are executed in the API layer.

6. `model/training_metrics.json`  
   Model quality evidence used in reporting and acceptance validation.

7. `data/eta_dataset.csv`  
   Generated dataset artifact (volume + required columns + reproducibility).

8. `tests/test_api.py`  
   Automated API checks proving service behavior remains stable.

9. OpenAPI / **Swagger** (`http://localhost:8090/docs` when running) and repo **[docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md)**  
   For integration with Java services and the gateway.

## 1) Install

```bash
cd ai-eta-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## 2) Generate dataset

```bash
python scripts/generate_dataset.py --rows 1500 --output data/eta_dataset.csv
```

Strict 5.3 rule mode is the default (`--noise-std 0.0`).
If you want extra training realism later, you can add noise explicitly:

```bash
python scripts/generate_dataset.py --rows 1500 --output data/eta_dataset.csv --noise-std 0.45
```

Expected columns:
- `distance_km`
- `speed_kmh`
- `weather` (`calm`, `windy`, `storm`)
- `traffic` (`low`, `medium`, `high`)
- `eta_hours`

Rules:
- Base ETA = `distance / speed`
- Weather factor: `windy +10%`, `storm +30%`
- Traffic factor: `medium +10%`, `high +20%`

## 3) Train model

```bash
python scripts/train_model.py --dataset data/eta_dataset.csv --model-output model/eta_model.pkl
```

## 4) Run API

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8090
```

OpenAPI / Swagger:
- Swagger UI: `http://localhost:8090/docs`
- ReDoc: `http://localhost:8090/redoc`
- OpenAPI JSON: `http://localhost:8090/openapi.json`

Health check:

```bash
curl http://localhost:8090/health
```

## 5) Predict ETA

```bash
curl -X POST http://localhost:8090/predict-eta \
  -H "Content-Type: application/json" \
  -d "{\"distance\":1200,\"speed\":30,\"weather\":\"calm\",\"traffic\":\"medium\"}"
```

Response example:

```json
{
  "eta_predicted": 44.09,
  "confidence_score": 0.9845
}
```

Response headers include:
- `X-Process-Time-Ms` (API processing time in milliseconds).

## 6) Tests

```bash
pytest -q
```

## API contract + Postman

- **Live contract**: OpenAPI JSON at `http://localhost:8090/openapi.json`, Swagger UI at `/docs`.
- Postman collection: `postman/AI-ETA.postman_collection.json`

## Integration hook (mock)

Simulate a Ship/Tracking-style HTTP call:

```bash
python scripts/mock_ship_client.py
```

Optional base URL:

```bash
ETA_BASE_URL=http://localhost:8090 python scripts/mock_ship_client.py
```

## Docker

From repository root:

```bash
docker compose build ai-eta-service
docker compose up -d ai-eta-service
```

Then call:
- `http://localhost:8090/health`
- `http://localhost:8090/predict-eta`
