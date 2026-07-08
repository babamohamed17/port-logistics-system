"""
Generate PortFlow presentation from presentationv1.pptx template (same EMSI design).
Run: python scripts/generate_presentation.py
"""
from __future__ import annotations

import io
import re
import shutil
from pathlib import Path

from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from pptx.util import Inches, Pt

DOCS = Path(__file__).resolve().parent.parent
TEMPLATE = DOCS / "presentationv1.pptx"
OUTPUT = DOCS / "presentation-portflow.pptx"
IMG = DOCS / "rapport" / "images"
TOTAL = 22


def _txt(shape, text: str):
    if not shape.has_text_frame:
        return
    tf = shape.text_frame
    tf.clear()
    p = tf.paragraphs[0]
    p.text = text
    for run in p.runs:
        run.font.name = run.font.name or "Calibri"


def _find(slide, name: str):
    for sh in slide.shapes:
        if sh.name == name:
            return sh
    return None


def _find_text(slide, fragment: str):
    frag = fragment.lower()
    for sh in slide.shapes:
        if sh.has_text_frame and frag in sh.text.lower():
            return sh
    return None


def _page(slide, n: int):
    for sh in slide.shapes:
        if sh.has_text_frame and re.match(r"^\d+\s*/\s*\d+$", sh.text.strip()):
            _txt(sh, f"{n} / {TOTAL}")
            return


def _replace_pic(slide, shape, path: Path | None):
    if shape is None or path is None or not path.is_file():
        return
    left, top, w, h = shape.left, shape.top, shape.width, shape.height
    el = shape._element
    el.getparent().remove(el)
    slide.shapes.add_picture(str(path), left, top, width=w, height=h)


def _pics(slide):
    return [sh for sh in slide.shapes if sh.shape_type == MSO_SHAPE_TYPE.PICTURE]


def build():
    shutil.copy2(TEMPLATE, OUTPUT)
    prs = Presentation(str(OUTPUT))

    # ── Slide 1 — Title ───────────────────────────────────────────────────────
    s = prs.slides[0]
    _txt(_find(s, "object 2"), "Année universitaire 2025 – 2026")
    _txt(_find(s, "object 4"), "Soutenance du Projet de Fin d'Études")
    _txt(
        _find(s, "object 12"),
        "PortFlow : Plateforme TOS microservices\npour la gestion terminal et la prédiction ETA",
    )
    _txt(
        _find(s, "object 13"),
        "Encadrée par :\nMme Oumayma Ouedrhiri\nM. Abderrahim Bellamjid",
    )
    _txt(_find(s, "object 16"), "Réalisé par :\nBaba Mohamed & Youssef Zaia")
    _replace_pic(s, _find(s, "object 15"), DOCS / "logo_emsi.png")
    _replace_pic(s, _find(s, "object 14"), IMG / "entreprise" / "logo_africa_corner.png")
    _replace_pic(s, _find(s, "object 3"), DOCS / "logo_emsi.png")

    # ── Slide 2 — Plan ────────────────────────────────────────────────────────
    s = prs.slides[1]
    _txt(
        _find(s, "object 10"),
        "1\tPrésentation de l'organisme\n\n"
        "2\tContexte général du projet\n\n"
        "3\tAnalyse et conception\n\n"
        "4\tArchitecture et technologies\n\n"
        "5\tImplémentation\n\n"
        "6\tConclusion",
    )
    _page(s, 1)

    # ── Slide 3 — Organisme ───────────────────────────────────────────────────
    s = prs.slides[2]
    _txt(_find(s, "object 50"), "Africa Corner Trading")
    _txt(_find(s, "object 8"), "Organisme d'accueil")
    _txt(_find(s, "object 14"), "Java, React, FastAPI, Docker")
    _txt(_find(s, "object 46"), "Logistique portuaire")
    _txt(_find(s, "object 39"), "Négoce")
    _txt(_find(s, "object 41"), "Import / Export")
    _txt(_find(s, "object 43"), "Digitalisation")
    _txt(_find(s, "object 48"), "Gestion terminal & flux conteneurs")
    for sh in _pics(s):
        if sh.name == "object 44" or sh.width.inches > 8:
            _replace_pic(s, sh, IMG / "entreprise" / "logo_africa_corner.png")
    _page(s, 2)

    # ── Slide 4 — Problématique ───────────────────────────────────────────────
    s = prs.slides[3]
    _txt(_find(s, "object 21"), "Problématique")
    _txt(
        _find(s, "object 33"),
        "Processus manuels (tableurs, courriels) sans visibilité temps réel consolidée.",
    )
    _txt(_find(s, "object 34"), "")
    _txt(
        _find(s, "object 30"),
        "Traçabilité insuffisante des mouvements de conteneurs au sein du terminal.",
    )
    _txt(
        _find(s, "object 27"),
        "Solutions TOS commerciales coûteuses et peu adaptées aux besoins spécifiques.",
    )
    _txt(
        _find(s, "object 37"),
        "Anticipation limitée des arrivées navires (ETA) pour dimensionner les ressources à quai.",
    )
    _page(s, 3)

    # ── Slide 5 — Objectifs ───────────────────────────────────────────────────
    s = prs.slides[4]
    _txt(_find(s, "object 32"), "Objectifs")
    _txt(_find(s, "object 34"), "Architecture microservices (7 services) déployée en Docker")
    _txt(_find(s, "object 41"), "Authentification JWT et contrôle d'accès RBAC multi-rôles")
    _txt(
        _find(s, "object 74"),
        "Cycle de vie complet des conteneurs avec traçabilité par mouvements",
    )
    _txt(_find(s, "object 4"), "Tableau de bord React temps réel (SSE) + portail client isolé")
    _txt(
        _find(s, "object 81"),
        "Prototype IA (Random Forest) — données synthétiques pour valider l'intégration avant AIS réelles",
    )
    _page(s, 4)

    # ── Slide 6 — Méthodologie ────────────────────────────────────────────────
    s = prs.slides[5]
    _txt(
        _find(s, "object 16"),
        "Conduite du projet | Méthode itérative et incrémentale\n\n"
        "Le projet a été mené sur quatre mois par un binôme selon une approche itérative "
        "et incrémentale : chaque cycle produit un incrément testable, intègre les retours "
        "des encadrants, puis enchaîne sur le suivant. Validation continue via Docker Compose, "
        "Postman et Playwright.",
    )
    for sh in _pics(s):
        if sh.width.inches > 8:
            _replace_pic(s, sh, IMG / "iteratif-incremental.png")
    _page(s, 5)

    # ── Slide 7 — Planification ───────────────────────────────────────────────
    s = prs.slides[6]
    _txt(_find(s, "object 13"), "Conduite du projet | Planification (4 mois)")
    for sh in _pics(s):
        if sh.width.inches > 10:
            _replace_pic(s, sh, IMG / "gantt-port-logistics.png")
    _page(s, 6)

    # ── Slide 8 — Organigramme ────────────────────────────────────────────────
    s = prs.slides[7]
    _txt(_find(s, "object 14"), "Organisme d'accueil | Organigramme Africa Corner Trading")
    pics = sorted(_pics(s), key=lambda p: (p.width.inches, p.left.inches), reverse=True)
    paths = [
        IMG / "entreprise" / "organigramme_africa_corner.png",
        IMG / "screenshots" / "admin-dashboard.png",
        IMG / "screenshots" / "admin-yard.png",
    ]
    for sh, path in zip(pics[:3], paths):
        _replace_pic(s, sh, path)
    _page(s, 7)

    # ── Slide 9 — Acteurs ─────────────────────────────────────────────────────
    s = prs.slides[8]
    _txt(_find(s, "object 16"), "Analyse fonctionnelle | Les acteurs")
    _txt(_find(s, "object 27"), "ADMIN")
    _txt(_find(s, "object 32"), "AGENT")
    agent_shape = _find(s, "object 32")
    if agent_shape:
        client = s.shapes.add_textbox(
            agent_shape.left,
            agent_shape.top + agent_shape.height + Inches(0.35),
            agent_shape.width,
            Inches(0.45),
        )
        _txt(client, "CLIENT")
    _page(s, 8)

    # ── Slide 10 — Besoins fonctionnels ───────────────────────────────────────
    s = prs.slides[9]
    _txt(_find(s, "object 16"), "Analyse fonctionnelle | Besoins fonctionnels")
    labels = {
        "object 83": "Authentification JWT & gestion des rôles",
        "object 85": "Cycle de vie des conteneurs",
        "object 86": "Gate-in / Gate-out & mouvements",
        "object 87": "Gestion du parc (yard)",
        "object 88": "Planification des escales navires",
        "object 90": "Prédiction ETA (IA)",
        "object 92": "Analytics & tableau de bord SSE",
        "object 94": "Portail client isolé",
    }
    for name, text in labels.items():
        sh = _find(s, name)
        if sh:
            _txt(sh, text)
    _page(s, 9)

    # ── Slide 11 — Besoins non fonctionnels ───────────────────────────────────
    s = prs.slides[10]
    _txt(_find(s, "object 16"), "Analyse fonctionnelle | Besoins non fonctionnels")
    nfr = {
        "object 85": "Performance (< 2 s, 95 %)",
        "object 86": "Sécurité (JWT, RBAC, OWASP)",
        "object 87": "Scalabilité (Docker)",
        "object 88": "Disponibilité (dégradation gracieuse)",
        "object 89": "Architecture microservices",
        "object 91": "Traçabilité & audit",
        "object 93": "Maintenabilité (Clean Architecture)",
        "object 95": "Multilingue FR / EN / AR",
    }
    for name, text in nfr.items():
        sh = _find(s, name)
        if sh:
            _txt(sh, text)
    _page(s, 10)

    # ── Slides 12–14 — Rôles (screenshots) ────────────────────────────────────
    role_slides = [
        (11, "Cas d'utilisation : ADMIN", IMG / "screenshots" / "admin-governance.png"),
        (12, "Cas d'utilisation : AGENT", IMG / "screenshots" / "admin-operations.png"),
        (13, "Cas d'utilisation : CLIENT", IMG / "screenshots" / "client-requests.png"),
    ]
    for idx, title, path in role_slides:
        s = prs.slides[idx]
        sh = _find_text(s, "diagramme") or _find(s, "object 24")
        if sh:
            _txt(sh, title)
        for pic in _pics(s):
            if pic.width.inches > 8:
                _replace_pic(s, pic, path)
        _page(s, idx)

    # ── Slides 15–17 — Flux métier (screenshots) ──────────────────────────────
    flow_slides = [
        (14, "Flux métier : Gate-In", IMG / "screenshots" / "admin-movements.png"),
        (15, "Flux métier : Gestion du parc", IMG / "screenshots" / "admin-yard.png"),
        (16, "Flux métier : Prédiction ETA", IMG / "screenshots" / "admin-dashboard.png"),
    ]
    for idx, title, path in flow_slides:
        s = prs.slides[idx]
        sh = _find_text(s, "diagramme") or _find_text(s, "séquence")
        if sh:
            _txt(sh, title)
        for pic in _pics(s):
            if pic.width.inches > 8:
                _replace_pic(s, pic, path)
        _page(s, idx)

    # ── Slide 18 — Diagramme de classes ─────────────────────────────────────
    s = prs.slides[17]
    _txt(_find(s, "object 16"), "Diagramme de classes — Domaine opérations")
    for pic in _pics(s):
        if pic.width.inches > 10:
            _replace_pic(s, pic, DOCS / "rapport" / "diagrams" / "class-diagram-operations.png")
    _page(s, 17)

    # ── Slide 19 — Architecture microservices ─────────────────────────────────
    s = prs.slides[18]
    _txt(_find(s, "object 16"), "Architecture microservices")
    _txt(_find(s, "object 31"), "Microservices\n(Spring Boot)")
    _txt(_find(s, "object 37"), "API Gateway\n+ Eureka")
    _txt(_find(s, "object 43"), "React Dashboard\n(Vite + MUI)")
    _txt(_find(s, "object 48"), "Requête HTTP / SSE")
    _txt(_find(s, "object 49"), "Réponse JSON / événements")
    _page(s, 18)

    # ── Slide 20 — Technologies ───────────────────────────────────────────────
    s = prs.slides[19]
    _txt(_find(s, "object 16"), "Technologies et outils")
    _txt(_find(s, "object 25"), "Frameworks")
    _txt(_find(s, "object 26"), "Spring Boot 3 • React 19 • FastAPI")
    _txt(_find(s, "object 27"), "Environnement")
    _txt(_find(s, "object 28"), "Docker Compose • MySQL 8 • Vite • IntelliJ / VS Code")
    _txt(_find(s, "object 30"), "Langages")
    _txt(_find(s, "object 31"), "Java 17 • TypeScript • Python 3")
    _txt(_find(s, "object 33"), "Outils équipe")
    _txt(_find(s, "object 34"), "Git • GitHub • Postman • Playwright")
    _txt(_find(s, "object 36"), "Sécurité & IA")
    _txt(_find(s, "object 37"), "JWT • scikit-learn • Random Forest")
    # Replace technology column images with PortFlow logos
    logo_cols = [
        IMG / "logos" / "spring-boot.png",
        IMG / "logos" / "react.png",
        IMG / "logos" / "docker.png",
        IMG / "logos" / "fastapi.png",
    ]
    big_pics = sorted([p for p in _pics(s) if p.width.inches > 1.5], key=lambda p: p.left)
    for pic, logo in zip(big_pics[:4], logo_cols):
        _replace_pic(s, pic, logo)
    _page(s, 19)

    # ── Slide 21 — Démonstration ──────────────────────────────────────────────
    s = prs.slides[20]
    _txt(_find(s, "object 6"), "Démonstration\n(navigateur — PortFlow)")
    _page(s, 20)

    # ── Slide 22 — Perspectives ───────────────────────────────────────────────
    s = prs.slides[21]
    _txt(
        _find(s, "object 28"),
        "Perspectives d'évolution : données AIS réelles, LSTM, Kubernetes, "
        "intégration EDI, monitoring Prometheus/Grafana, application mobile terrain.",
    )
    _page(s, 21)

    # ── Slide 23 — Merci ──────────────────────────────────────────────────────
    s = prs.slides[22]
    _txt(_find(s, "object 2"), "Merci pour votre attention")

    prs.save(str(OUTPUT))
    print(f"Saved: {OUTPUT}")
    print(f"Slides: {len(prs.slides)}")


if __name__ == "__main__":
    build()
