from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class WeatherEnum(str, Enum):
    calm = "calm"
    windy = "windy"
    storm = "storm"


class TrafficEnum(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


class PredictEtaRequest(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "distance": 1200,
                    "speed": 30,
                    "weather": "calm",
                    "traffic": "medium",
                }
            ]
        }
    )

    distance: float = Field(..., gt=0, description="Remaining distance in kilometers.")
    speed: float = Field(..., gt=0, description="Current vessel speed in km/h.")
    weather: WeatherEnum = Field(..., description="Current weather condition.")
    traffic: TrafficEnum = Field(..., description="Current traffic level.")


class PredictEtaResponse(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {"eta_predicted": 43.33, "confidence_score": 0.9053},
            ]
        }
    )

    eta_predicted: float = Field(..., description="Predicted ETA in hours.")
    confidence_score: Optional[float] = Field(
        default=None,
        ge=0,
        le=1,
        description="Optional confidence score from 0 to 1.",
    )


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
