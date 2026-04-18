from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
import pandas as pd


WEATHER_FACTORS = {"calm": 1.0, "windy": 1.1, "storm": 1.3}
TRAFFIC_FACTORS = {"low": 1.0, "medium": 1.1, "high": 1.2}


def generate_dataset(rows: int, random_seed: int, noise_std: float = 0.0) -> pd.DataFrame:
    rng = np.random.default_rng(random_seed)
    distance = rng.uniform(80, 2500, rows).round(2)
    speed = rng.uniform(12, 45, rows).round(2)
    weather = rng.choice(list(WEATHER_FACTORS.keys()), size=rows, p=[0.5, 0.35, 0.15])
    traffic = rng.choice(list(TRAFFIC_FACTORS.keys()), size=rows, p=[0.45, 0.35, 0.2])

    base_eta = distance / speed
    eta_adjusted = np.array(
        [
            base_eta[i] * WEATHER_FACTORS[str(weather[i])] * TRAFFIC_FACTORS[str(traffic[i])]
            for i in range(rows)
        ]
    )
    if noise_std > 0:
        noise = rng.normal(loc=0.0, scale=noise_std, size=rows)
        eta_hours = np.maximum(eta_adjusted + noise, 0.1).round(3)
    else:
        # Strict compliance mode: ETA follows business rules exactly.
        eta_hours = eta_adjusted.round(3)

    return pd.DataFrame(
        {
            "distance_km": distance,
            "speed_kmh": speed,
            "weather": weather,
            "traffic": traffic,
            "eta_hours": eta_hours,
        }
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate simulated vessel ETA dataset.")
    parser.add_argument("--rows", type=int, default=1500, help="Number of rows to generate (>=1000 recommended).")
    parser.add_argument("--seed", type=int, default=42, help="Random seed for reproducibility.")
    parser.add_argument("--output", type=Path, default=Path("data/eta_dataset.csv"), help="CSV output path.")
    parser.add_argument(
        "--noise-std",
        type=float,
        default=0.0,
        help="Optional Gaussian noise std. Keep 0.0 for strict 5.3 rule compliance.",
    )
    args = parser.parse_args()

    df = generate_dataset(rows=args.rows, random_seed=args.seed, noise_std=args.noise_std)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(args.output, index=False)
    print(f"Generated dataset with {len(df)} rows at {args.output}")


if __name__ == "__main__":
    main()
