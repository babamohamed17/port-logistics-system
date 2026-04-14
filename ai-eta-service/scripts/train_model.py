from __future__ import annotations

import argparse
import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder


def train(dataset_path: Path, model_path: Path, metrics_path: Path, random_seed: int) -> dict:
    df = pd.read_csv(dataset_path)
    required_cols = {"distance_km", "speed_kmh", "weather", "traffic", "eta_hours"}
    missing = required_cols.difference(df.columns)
    if missing:
        raise ValueError(f"Dataset missing required columns: {sorted(missing)}")

    x = df[["distance_km", "speed_kmh", "weather", "traffic"]]
    y = df["eta_hours"]

    x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=0.2, random_state=random_seed)

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", "passthrough", ["distance_km", "speed_kmh"]),
            ("cat", OneHotEncoder(handle_unknown="ignore"), ["weather", "traffic"]),
        ]
    )

    estimator = RandomForestRegressor(
        n_estimators=300,
        max_depth=18,
        random_state=random_seed,
        n_jobs=-1,
    )

    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("model", estimator),
        ]
    )
    pipeline.fit(x_train, y_train)

    y_pred = pipeline.predict(x_test)
    metrics = {
        "mae": float(mean_absolute_error(y_test, y_pred)),
        "rmse": float(mean_squared_error(y_test, y_pred) ** 0.5),
        "r2": float(r2_score(y_test, y_pred)),
        "train_rows": int(len(x_train)),
        "test_rows": int(len(x_test)),
    }

    model_path.parent.mkdir(parents=True, exist_ok=True)
    payload = {"pipeline": pipeline, "estimator": estimator}
    joblib.dump(payload, model_path)

    metrics_path.parent.mkdir(parents=True, exist_ok=True)
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


def main() -> None:
    parser = argparse.ArgumentParser(description="Train ETA prediction model.")
    parser.add_argument("--dataset", type=Path, default=Path("data/eta_dataset.csv"), help="Input CSV dataset path.")
    parser.add_argument("--model-output", type=Path, default=Path("model/eta_model.pkl"), help="Output model path.")
    parser.add_argument(
        "--metrics-output",
        type=Path,
        default=Path("model/training_metrics.json"),
        help="Output metrics JSON path.",
    )
    parser.add_argument("--seed", type=int, default=42, help="Random seed.")
    args = parser.parse_args()

    metrics = train(args.dataset, args.model_output, args.metrics_output, args.seed)
    print("Training complete")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
