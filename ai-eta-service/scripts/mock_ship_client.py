#!/usr/bin/env python3
"""
Mock integration: simulates another microservice (e.g. Ship / Tracking) calling the AI ETA API over HTTP.

Usage (service must be running, model loaded):
  python scripts/mock_ship_client.py
  python scripts/mock_ship_client.py --base-url http://localhost:8090

Environment:
  ETA_BASE_URL  overrides --base-url (default http://localhost:8090)
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request


def main() -> int:
    parser = argparse.ArgumentParser(description="Mock Ship/Tracking client for POST /predict-eta")
    parser.add_argument(
        "--base-url",
        default=os.environ.get("ETA_BASE_URL", "http://localhost:8090"),
        help="AI ETA service base URL",
    )
    args = parser.parse_args()
    base = args.base_url.rstrip("/")
    url = f"{base}/predict-eta"
    payload = {
        "distance": 1200,
        "speed": 30,
        "weather": "calm",
        "traffic": "medium",
    }
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read().decode("utf-8")
            process_ms = resp.headers.get("X-Process-Time-Ms", "?")
            print(f"[mock_ship_client] POST {url}")
            print(f"[mock_ship_client] X-Process-Time-Ms: {process_ms}")
            print(raw)
            return 0
    except urllib.error.HTTPError as e:
        print(f"HTTP {e.code}: {e.read().decode('utf-8', errors='replace')}", file=sys.stderr)
        return 1
    except urllib.error.URLError as e:
        print(f"Request failed: {e.reason}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
