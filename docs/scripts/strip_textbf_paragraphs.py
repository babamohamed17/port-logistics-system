"""Remove \\textbf{...} from rapport .tex files (paragraphs only — titles use \\section etc.)."""
from __future__ import annotations

import re
from pathlib import Path

RAPPORT = Path(__file__).resolve().parent.parent / "rapport"
MAIN = Path(__file__).resolve().parent.parent / "Port_Logistics_Rapport.tex"

ACTIVE = {
    "front-matter.tex",
    "introduction-generale.tex",
    "chapitre01-organisme.tex",
    "chapitre02-analyse-projet.tex",
    "chapitre03-modelisation.tex",
    "chapitre04-aspects-techniques.tex",
    "chapitre05-mise-en-oeuvre.tex",
    "chapitre10-conclusion-biblio.tex",
    "annexes.tex",
    "glossaire.tex",
}


def strip_textbf(text: str) -> str:
    token = r"\textbf{"
    while True:
        idx = text.find(token)
        if idx == -1:
            break
        start = idx + len(token)
        depth = 1
        i = start
        while i < len(text) and depth > 0:
            ch = text[i]
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
            i += 1
        content = text[start : i - 1]
        text = text[:idx] + content + text[i:]
    return text


def process_file(path: Path) -> int:
    original = path.read_text(encoding="utf-8")
    updated = strip_textbf(original)
    if updated != original:
        path.write_text(updated, encoding="utf-8")
        return original.count(r"\textbf{")
    return 0


def main():
    total = 0
    for path in sorted(RAPPORT.rglob("*.tex")):
        if path.name not in ACTIVE and path.parent.name != "fragments":
            continue
        n = process_file(path)
        if n:
            print(f"{path.relative_to(RAPPORT.parent)}: removed {n} \\textbf")
            total += n
    n = process_file(MAIN)
    if n:
        print(f"Port_Logistics_Rapport.tex: removed {n} \\textbf")
        total += n
    print(f"Done. Total removals: {total}")


if __name__ == "__main__":
    main()
