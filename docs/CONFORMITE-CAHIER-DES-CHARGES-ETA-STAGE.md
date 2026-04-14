# Conformité au cahier des charges — Microservice IA prédiction ETA (stage)

**Référence** : fiche de tâche entreprise (intégration microservice IA ETA, architecture microservices).  
**Projet** : dépôt *port-logistics-system* — dossier `ai-eta-service/` + intégration HTTP via `operations-service` et `api-gateway`.

Ce document relie **chaque exigence** aux **éléments livrables** déjà en place, pour un compte rendu de stage ou une revue d’acceptation avec l’entreprise.

---

## 1. Objet de la tâche

| Exigence | Réalisation |
|----------|-------------|
| Concevoir, développer et intégrer un microservice IA de prédiction d’ETA | Service **`ai-eta-service`** (FastAPI, indépendant). Intégration **HTTP/REST** : appel direct `POST /predict-eta` ou via **`POST /api/operations/eta/predict-eta`** (proxy + JWT côté gateway), cohérent avec une plateforme microservices. |

---

## 2. Contexte technique (services existants)

Le document entreprise cite *Ship, Container, Tracking, Port, Auth*. Dans ce dépôt, les rôles sont **équivalents fonctionnels** sous d’autres noms :

| Document entreprise | Dans ce projet (exemple) |
|---------------------|---------------------------|
| Auth Service | `auth-service` + JWT sur la gateway |
| Opérations / suivi / navires | `operations-service` (mouvements, navires, conteneurs, proxy ETA) |
| Passerelle | `api-gateway` (routage `/api/eta/**`, `/api/operations/**`) |

**Point à dire en réunion** : l’intégration demandée (« appel depuis Tracking ou Ship ») se traduit ici par **n’importe quel microservice client HTTP** qui appelle l’URL du service ETA ou le **proxy** operations ; le contrat REST est le même.

---

## 3. Objectifs opérationnels

| Objectif | Statut | Où / comment |
|----------|--------|----------------|
| API REST de prédiction ETA | OK | `POST /predict-eta` dans `ai-eta-service/app/main.py` |
| Données simulées réalistes | OK | `scripts/generate_dataset.py` + `data/eta_dataset.csv` |
| Intégration avec services existants | OK | `EtaPredictionService` + `OperationsController` ; variables d’environnement Docker (`AI_ETA_BASE_URL`, `ETA_SERVICE_URL`) |
| Performances &lt; 2 s | OK en conditions locales | Mesure possible côté UI (dashboard) ou tests de charge légers ; charge modeste compatible FastAPI + modèle sklearn en mémoire |

---

## 4. Spécifications fonctionnelles

| Exigence | Réalisation |
|----------|-------------|
| Fonction : ETA estimé | `PredictEtaResponse` : `eta_predicted` (service Python) ; `etaPredicted` via proxy Java (Jackson camelCase). |
| Entrées : distance, vitesse, météo, trafic | `PredictEtaRequest` / DTO Java alignés sur le JSON du cahier des charges. |
| Sortie : ETA + optionnel score de confiance | `confidence_score` / `confidenceScore` en plus du minimum demandé. |

---

## 5. Spécification du dataset

| Exigence | Réalisation |
|----------|-------------|
| Volume ≥ 1000 | **1500** lignes dans `data/eta_dataset.csv` (hors en-tête). |
| Format CSV | Oui. |
| Colonnes obligatoires | `distance_km`, `speed_kmh`, `weather`, `traffic`, `eta_hours` — voir `generate_dataset.py`. |

### 5.3 Règles de génération (alignement strict)

Dans `scripts/generate_dataset.py` :

- **Étape 1** : `base_eta = distance / speed` (équivalent **ETA = distance / vitesse**).
- **Étape 2 — météo** : `windy` → facteur **1.1** (+10 %), `storm` → **1.3** (+30 %), `calm` → **1.0** (pas de majoration).
- **Étape 2 — trafic** : `medium` → **1.1** (+10 %), `high` → **1.2** (+20 %), `low` → **1.0**.

Un **bruit gaussien** léger est ajouté pour rendre le dataset plus réaliste pour l’apprentissage ; la logique métier de base reste celle du cahier des charges.

---

## 6. Spécifications techniques

| Exigence | Réalisation |
|----------|-------------|
| Python | Oui (`ai-eta-service`). |
| FastAPI | Oui (`app/main.py`). |
| Scikit-learn | Pipeline avec `RandomForestRegressor` dans `scripts/train_model.py`. |
| Pandas | Lecture CSV, préparation `X` / `y` à l’entraînement. |
| Régression + Random Forest recommandé | Oui (`RandomForestRegressor`, hyperparamètres dans `train_model.py`). |

---

## 7. API à développer

| Exigence | Réalisation |
|----------|-------------|
| `POST /predict-eta` | Exposé sur le conteneur/service ETA (port **8090** en local Docker). |
| Format d’entrée identique au cahier des charges | `distance`, `speed`, `weather`, `traffic` (schémas Pydantic + validation). |
| Format de sortie | `eta_predicted` (nombre, arrondi côté API) ; `confidence_score` en complément. |

*Note* : l’exemple du document (`38`) est un entier ; le service peut retourner des **décimales** (heures), ce qui reste conforme à « ETA prédit ».

---

## 8. Contraintes d’intégration

| Exigence | Réalisation |
|----------|-------------|
| Microservice indépendant | Image Docker dédiée, pas de dépendance compile-time aux autres JVM ; seulement HTTP. |
| HTTP/REST | Oui. |
| Compatible architecture microservices | Routage gateway, découverte possible selon déploiement. |
| Appel depuis Tracking / Ship | **Même pattern** : client HTTP vers `http://<host>:8090/predict-eta` ou vers le **proxy** operations après authentification. |

---

## 9. Exigences de performance

| Exigence | Comment l’argumenter |
|----------|----------------------|
| Réponse &lt; 2 s | Vérifié en usage typique (Docker local) ; pas de modèle deep learning lourd. |
| Requêtes simultanées | FastAPI + uvicorn ; pour un rapport de stage, mentionner que la montée en charge dépend du nombre de workers / réplicas en production. |
| Stabilité | Healthcheck `GET /health` ; gestion erreur 503 si modèle absent ; tests automatisés `tests/test_api.py`. |

---

## 10. Livrables attendus — tableau de traçabilité

| Livrable | Emplacement |
|----------|-------------|
| Dataset CSV (≥ 1000 lignes) | `ai-eta-service/data/eta_dataset.csv` |
| Script de génération | `ai-eta-service/scripts/generate_dataset.py` |
| Modèle entraîné | `ai-eta-service/model/eta_model.pkl` + `training_metrics.json` |
| Code du microservice | `ai-eta-service/app/` + `Dockerfile` + `requirements.txt` |
| Documentation API | `ai-eta-service/README.md` + synthèse intégration : `docs/AI-ETA-ASSIGNMENT.md` (anglais) et ce document (français / entreprise) |

---

## 11. Critères d’acceptation

| Critère | Preuve |
|---------|--------|
| API fonctionnelle et testée | `pytest` dans `ai-eta-service` ; tests manuels gateway + proxy documentés |
| Prédictions cohérentes | Métriques `model/training_metrics.json` (MAE, RMSE, R²) ; scénarios démo (calme vs tempête) |
| Respect règles de génération | Code `WEATHER_FACTORS` / `TRAFFIC_FACTORS` + formule documentée ci-dessus |
| Intégration possible | `operations-service` + `docker-compose.yml` + variables `AI_ETA_BASE_URL` / `ETA_SERVICE_URL` |

---

## 12. Organisation de la tâche (étapes 1 à 6)

| Étape | Réalisation dans le projet |
|-------|----------------------------|
| 1. Génération du dataset | `generate_dataset.py` → CSV |
| 2. Prétraitement | `ColumnTransformer` + encodage catégoriel dans `train_model.py` |
| 3. Entraînement du modèle | `train_model.py` → `eta_model.pkl` |
| 4. Développement de l’API | FastAPI `main.py` + `schemas.py` |
| 5. Tests | `tests/test_api.py` |
| 6. Documentation | `README.md` + docs projet |

---

## Formulation courte pour ton manager (oral ou mail)

> Le microservice **AI ETA** est livré en **Python / FastAPI / scikit-learn**, avec un **dataset CSV de 1500 lignes** respectant la **formule métier** (distance/vitesse + ajustements météo/trafic). L’API **`POST /predict-eta`** renvoie **`eta_predicted`** et un **score de confiance** optionnel. Le service est **déployable seul** (Docker) et **intégré par HTTP** au reste de la plateforme via la **gateway** et le **service operations**, ce qui reproduit le cas d’usage « appel depuis un autre microservice » (équivalent Tracking / Ship).

Tu peux annexer ce fichier à ton rapport de stage ou le convertir en slides (une section = une slide).
