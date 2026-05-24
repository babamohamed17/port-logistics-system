# Images entreprise — chapitre 1 (Africa Corner)

Place your files here (recommended). The report also accepts the same names in `docs/` (legacy).

| Fichier | Figure | Section |
|---------|--------|---------|
| `logo_africa_corner.png` | Figure 1.1 | §1.4.1 Africa Corner — logo |
| `organigramme_africa_corner.png` | Figure 1.2 | §1.4 — organigramme |

## How to add the logo

1. Obtain the official **Africa Corner** logo (PNG, fond transparent de préférence).
2. Copy it to:
   ```
   docs/rapport/images/entreprise/logo_africa_corner.png
   ```
3. Recompile from `docs/`:
   ```powershell
   pdflatex Port_Logistics_Rapport.tex
   pdflatex Port_Logistics_Rapport.tex
   ```

The TikZ placeholder (“Africa Corner / Logistique & Commerce”) disappears as soon as the PNG exists.

## Overleaf

Include in your zip:

```
rapport/images/entreprise/logo_africa_corner.png
rapport/images/entreprise/organigramme_africa_corner.png   (optional)
```

## EMSI logo (title page)

Separate file at project root for the title page:

```
docs/logo_emsi.png
```
