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

## API Contract + Postman

- Contract details: `docs/API-CONTRACT.md`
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
