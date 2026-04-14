from __future__ import annotations

import logging
import os

from fastapi import FastAPI, HTTPException

from app.middleware import RequestTimingMiddleware
from app.model_loader import EtaModelBundle, load_model
from app.schemas import HealthResponse, PredictEtaRequest, PredictEtaResponse

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("ai_eta")

OPENAPI_TAGS = [
    {
        "name": "health",
        "description": "Liveness and model load status.",
    },
    {
        "name": "prediction",
        "description": "Vessel ETA regression output (`eta_predicted` in hours, `confidence_score` in [0,1]).",
    },
]

app = FastAPI(
    title="AI ETA Prediction Service",
    version="1.0.0",
    description=(
        "Predict vessel ETA using a regression model trained on simulated maritime data. "
        "**Contract:** OpenAPI JSON at `/openapi.json`, interactive docs at `/docs` (Swagger UI)."
    ),
    openapi_tags=OPENAPI_TAGS,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.add_middleware(RequestTimingMiddleware)

MODEL_BUNDLE: EtaModelBundle | None = None


@app.on_event("startup")
def startup() -> None:
    global MODEL_BUNDLE
    model_path = os.getenv("ETA_MODEL_PATH", "model/eta_model.pkl")
    MODEL_BUNDLE = load_model(model_path)
    logger.info("Model loaded from %s", model_path)


@app.get(
    "/health",
    response_model=HealthResponse,
    tags=["health"],
    summary="Health check",
)
def health() -> HealthResponse:
    return HealthResponse(status="ok", model_loaded=MODEL_BUNDLE is not None)


@app.post(
    "/predict-eta",
    response_model=PredictEtaResponse,
    tags=["prediction"],
    summary="Predict ETA",
    response_description="Predicted ETA in hours and optional confidence in [0,1].",
)
def predict_eta(payload: PredictEtaRequest) -> PredictEtaResponse:
    if MODEL_BUNDLE is None:
        raise HTTPException(status_code=503, detail="Model is not loaded")

    eta_predicted, confidence = MODEL_BUNDLE.predict(
        distance=payload.distance,
        speed=payload.speed,
        weather=payload.weather.value,
        traffic=payload.traffic.value,
    )
    out = PredictEtaResponse(
        eta_predicted=round(eta_predicted, 2),
        confidence_score=round(confidence, 4),
    )
    logger.info(
        "prediction distance=%s speed=%s weather=%s traffic=%s eta_hours=%s confidence=%s",
        payload.distance,
        payload.speed,
        payload.weather.value,
        payload.traffic.value,
        out.eta_predicted,
        out.confidence_score,
    )
    return out
