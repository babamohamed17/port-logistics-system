from __future__ import annotations

import os

from fastapi import FastAPI, HTTPException

from app.model_loader import EtaModelBundle, load_model
from app.schemas import HealthResponse, PredictEtaRequest, PredictEtaResponse


app = FastAPI(
    title="AI ETA Prediction Service",
    version="1.0.0",
    description="Predict vessel ETA using a regression model trained on simulated maritime data.",
)

MODEL_BUNDLE: EtaModelBundle | None = None


@app.on_event("startup")
def startup() -> None:
    global MODEL_BUNDLE
    model_path = os.getenv("ETA_MODEL_PATH", "model/eta_model.pkl")
    MODEL_BUNDLE = load_model(model_path)


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok", model_loaded=MODEL_BUNDLE is not None)


@app.post("/predict-eta", response_model=PredictEtaResponse)
def predict_eta(payload: PredictEtaRequest) -> PredictEtaResponse:
    if MODEL_BUNDLE is None:
        raise HTTPException(status_code=503, detail="Model is not loaded")

    eta_predicted, confidence = MODEL_BUNDLE.predict(
        distance=payload.distance,
        speed=payload.speed,
        weather=payload.weather.value,
        traffic=payload.traffic.value,
    )
    return PredictEtaResponse(
        eta_predicted=round(eta_predicted, 2),
        confidence_score=round(confidence, 4),
    )
