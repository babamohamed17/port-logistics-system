#!/usr/bin/env python3
"""Génère les figures d'évaluation du modèle ETA pour le rapport PFE."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import joblib
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.tree import DecisionTreeRegressor

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.generate_dataset import TRAFFIC_FACTORS, WEATHER_FACTORS  # noqa: E402

PORT_BLUE = "#0052A3"
PORT_GOLD = "#CC9900"
PORT_BG = "#E8F0FC"
RANDOM_SEED = 42


def load_split(dataset_path: Path):
    df = pd.read_csv(dataset_path)
    x = df[["distance_km", "speed_kmh", "weather", "traffic"]]
    y = df["eta_hours"]
    return train_test_split(x, y, test_size=0.2, random_state=RANDOM_SEED)


def make_pipeline(estimator) -> Pipeline:
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", "passthrough", ["distance_km", "speed_kmh"]),
            ("cat", OneHotEncoder(handle_unknown="ignore"), ["weather", "traffic"]),
        ]
    )
    return Pipeline([("preprocessor", preprocessor), ("model", estimator)])


def physical_baseline(x_test: pd.DataFrame) -> np.ndarray:
    weather = x_test["weather"].map(WEATHER_FACTORS).to_numpy()
    traffic = x_test["traffic"].map(TRAFFIC_FACTORS).to_numpy()
    return (x_test["distance_km"].to_numpy() / x_test["speed_kmh"].to_numpy()) * weather * traffic


def evaluate_models(x_train, x_test, y_train, y_test) -> dict[str, dict[str, float]]:
    results: dict[str, dict[str, float]] = {}

    y_phys = physical_baseline(x_test)
    results["Règle physique"] = {
        "mae": float(mean_absolute_error(y_test, y_phys)),
        "rmse": float(mean_squared_error(y_test, y_phys) ** 0.5),
        "r2": float(r2_score(y_test, y_phys)),
    }

    for label, estimator in [
        ("Régression linéaire", LinearRegression()),
        ("Arbre unique", DecisionTreeRegressor(random_state=RANDOM_SEED, max_depth=12)),
        ("Forêt aléatoire", RandomForestRegressor(n_estimators=300, max_depth=18, random_state=RANDOM_SEED, n_jobs=-1)),
    ]:
        pipe = make_pipeline(estimator)
        pipe.fit(x_train, y_train)
        y_pred = pipe.predict(x_test)
        results[label] = {
            "mae": float(mean_absolute_error(y_test, y_pred)),
            "rmse": float(mean_squared_error(y_test, y_pred) ** 0.5),
            "r2": float(r2_score(y_test, y_pred)),
        }

    return results


def plot_predicted_vs_actual(y_test, y_pred, metrics: dict, out_path: Path) -> None:
    fig, ax = plt.subplots(figsize=(6.2, 5.2))
    ax.scatter(y_test, y_pred, alpha=0.55, s=28, color=PORT_BLUE, edgecolors="white", linewidths=0.4)
    lo = min(y_test.min(), y_pred.min())
    hi = max(y_test.max(), y_pred.max())
    ax.plot([lo, hi], [lo, hi], linestyle="--", color=PORT_GOLD, linewidth=1.6, label="Prédiction parfaite")
    ax.set_xlabel("ETA réelle (h)")
    ax.set_ylabel("ETA prédite (h)")
    ax.set_title("Prédiction vs réalité — Random Forest (jeu de test)")
    ax.grid(True, alpha=0.25)
    text = f"MAE = {metrics['mae']:.2f} h\nRMSE = {metrics['rmse']:.2f} h\nR² = {metrics['r2']:.3f}"
    ax.text(0.04, 0.96, text, transform=ax.transAxes, va="top", ha="left", fontsize=9,
            bbox=dict(boxstyle="round,pad=0.35", facecolor=PORT_BG, edgecolor=PORT_BLUE, alpha=0.95))
    ax.legend(loc="lower right")
    fig.tight_layout()
    fig.savefig(out_path, dpi=180, bbox_inches="tight")
    plt.close(fig)


def plot_feature_importance(pipeline: Pipeline, out_path: Path) -> None:
    preprocessor: ColumnTransformer = pipeline.named_steps["preprocessor"]
    model: RandomForestRegressor = pipeline.named_steps["model"]
    names = preprocessor.get_feature_names_out()
    importances = model.feature_importances_
    order = np.argsort(importances)
    labels = [n.replace("num__", "").replace("cat__", "") for n in names[order]]
    values = importances[order]

    fig, ax = plt.subplots(figsize=(6.4, 4.2))
    ax.barh(labels, values, color=PORT_BLUE, alpha=0.85)
    ax.set_xlabel("Importance relative")
    ax.set_title("Importance des variables — Random Forest")
    ax.grid(axis="x", alpha=0.25)
    fig.tight_layout()
    fig.savefig(out_path, dpi=180, bbox_inches="tight")
    plt.close(fig)


def plot_model_comparison(results: dict[str, dict[str, float]], out_path: Path) -> None:
    labels = list(results.keys())
    mae = [results[k]["mae"] for k in labels]
    x = np.arange(len(labels))

    fig, ax = plt.subplots(figsize=(7.0, 4.6))
    bars = ax.bar(x, mae, color=[PORT_BG if i < len(labels) - 1 else PORT_BLUE for i in range(len(labels))],
                  edgecolor=PORT_BLUE, linewidth=0.8)
    bars[-1].set_alpha(1.0)
    ax.set_xticks(x)
    ax.set_xticklabels(labels, rotation=15, ha="right")
    ax.set_ylabel("MAE (h)")
    ax.set_title("Comparaison des modèles de régression ETA")
    ax.grid(axis="y", alpha=0.25)
    for bar, value in zip(bars, mae):
        ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.08, f"{value:.2f}",
                ha="center", va="bottom", fontsize=8)
    fig.tight_layout()
    fig.savefig(out_path, dpi=180, bbox_inches="tight")
    plt.close(fig)


def main() -> None:
    parser = argparse.ArgumentParser(description="Plot ETA model evaluation figures.")
    parser.add_argument("--dataset", type=Path, default=ROOT / "data" / "eta_dataset.csv")
    parser.add_argument("--model", type=Path, default=ROOT / "model" / "eta_model.pkl")
    parser.add_argument("--metrics", type=Path, default=ROOT / "model" / "training_metrics.json")
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=ROOT.parent / "docs" / "rapport" / "images" / "model",
    )
    args = parser.parse_args()

    args.output_dir.mkdir(parents=True, exist_ok=True)

    x_train, x_test, y_train, y_test = load_split(args.dataset)
    payload = joblib.load(args.model)
    pipeline: Pipeline = payload["pipeline"]

    y_pred = pipeline.predict(x_test)
    metrics = {
        "mae": float(mean_absolute_error(y_test, y_pred)),
        "rmse": float(mean_squared_error(y_test, y_pred) ** 0.5),
        "r2": float(r2_score(y_test, y_pred)),
    }
    args.metrics.write_text(json.dumps({**metrics, "train_rows": len(x_train), "test_rows": len(x_test)}, indent=2), encoding="utf-8")

    comparison = evaluate_models(x_train, x_test, y_train, y_test)

    plot_predicted_vs_actual(y_test, y_pred, metrics, args.output_dir / "eta-predicted-vs-actual.png")
    plot_feature_importance(pipeline, args.output_dir / "eta-feature-importance.png")
    plot_model_comparison(comparison, args.output_dir / "eta-model-comparison.png")

    print("Figures written to", args.output_dir)
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
