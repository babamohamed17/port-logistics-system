# Diagrammes pour le rapport LaTeX (`Rapport_Port_Logistics_EMSI.tex`)

Générer les PNG **depuis le dossier `docs/`** (où se trouvent les fichiers `.puml` à la racine de `docs/`) :

```powershell
cd docs
java -jar plantuml.jar -tpng -o diagrams/port use-case-diagram.puml
java -jar plantuml.jar -tpng -o diagrams/port sequence-login.puml
java -jar plantuml.jar -tpng -o diagrams/port sequence-gate-in.puml
java -jar plantuml.jar -tpng -o diagrams/port class-diagram.puml
```

Renommer si besoin pour correspondre au rapport :

- `use-case-diagram.png` → `01_use_case.png`
- `sequence-login.png` → `02_sequence_login.png`
- `sequence-gate-in.png` → `03_sequence_gate_in.png`
- `class-diagram.png` → `04_class_diagram.png`

Ou en une commande après renommage manuel. Le fichier LaTeX cherche `diagrams/port/01_use_case.png`, etc.

**Sans PlantUML** : le PDF affiche des encadrés avec les instructions (comme dans le rapport MEMS).

Télécharger PlantUML : https://plantuml.com/download
