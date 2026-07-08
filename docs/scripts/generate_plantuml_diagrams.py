#!/usr/bin/env python3
"""Regénère les PNG PlantUML du rapport (UTF-8 + thème PortFlow)."""

from __future__ import annotations

import re
from pathlib import Path

try:
    from plantuml import PlantUML
except ImportError as exc:
    raise SystemExit("pip install plantuml") from exc

DIAGRAMS = Path(__file__).resolve().parents[1] / "rapport" / "diagrams"
SOURCES = [
    "class-diagram-operations",
    "activity-gate-in",
    "activity-eta-prediction",
]
INCLUDE_RE = re.compile(r"^\s*!include\s+(.+?)\s*$", re.MULTILINE)


def expand_includes(text: str, base_dir: Path) -> str:
    def replace(match: re.Match[str]) -> str:
        include_path = base_dir / match.group(1).strip()
        included = include_path.read_text(encoding="utf-8")
        return expand_includes(included, base_dir)

    return INCLUDE_RE.sub(replace, text)


def render_png(name: str) -> None:
    src = DIAGRAMS / f"{name}.puml"
    out = DIAGRAMS / f"{name}.png"
    text = expand_includes(src.read_text(encoding="utf-8"), DIAGRAMS)
    engine = PlantUML(url="http://www.plantuml.com/plantuml/png/")
    content = engine.processes(text)
    out.write_bytes(content)
    print(f"Wrote {out} ({out.stat().st_size} bytes)")


if __name__ == "__main__":
    for diagram in SOURCES:
        render_png(diagram)
