from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor


@dataclass
class EtaModelBundle:
    pipeline: Any
    estimator: RandomForestRegressor

    def predict(self, distance: float, speed: float, weather: str, traffic: str) -> tuple[float, float]:
        input_df = pd.DataFrame(
            [
                {
                    "distance_km": distance,
                    "speed_kmh": speed,
                    "weather": weather,
                    "traffic": traffic,
                }
            ]
        )
        eta_prediction = float(self.pipeline.predict(input_df)[0])

        transformed = self.pipeline.named_steps["preprocessor"].transform(input_df)
        tree_predictions = np.array([tree.predict(transformed)[0] for tree in self.estimator.estimators_], dtype=float)
        std = float(np.std(tree_predictions))
        # Confidence score normalized by relative dispersion.
        confidence = float(np.clip(1.0 - (std / max(eta_prediction, 1.0)), 0.0, 1.0))
        return max(eta_prediction, 0.01), confidence


def load_model(model_path: str | None = None) -> EtaModelBundle:
    path = model_path or os.getenv("ETA_MODEL_PATH", "model/eta_model.pkl")
    payload = joblib.load(path)
    pipeline = payload["pipeline"]
    estimator = payload["estimator"]
    return EtaModelBundle(pipeline=pipeline, estimator=estimator)
