# Contrat API — AI ETA Prediction Service

## Swagger / OpenAPI

| Ressource | URL |
|-----------|-----|
| **Swagger UI** | `GET /docs` |
| **ReDoc** | `GET /redoc` |
| **Schéma OpenAPI (JSON)** | `GET /openapi.json` |

Import dans **Postman** : `File → Import → Link` et coller `http://localhost:8090/openapi.json` (service démarré), ou importer la collection du dépôt : `postman/AI-ETA.postman_collection.json`.

## En-têtes de réponse

- **`X-Process-Time-Ms`** : durée de traitement côté service Python (middleware), en millisecondes. Utile pour vérifier l’objectif &lt; 2 s de bout en bout (réseau + proxy non inclus dans cette valeur seule).

## Endpoints

### `GET /health`

Réponse : `{ "status": "ok", "model_loaded": true }`

### `POST /predict-eta`

**Corps (JSON)**

| Champ | Type | Description |
|-------|------|-------------|
| `distance` | number &gt; 0 | Distance restante (km) |
| `speed` | number &gt; 0 | Vitesse (km/h) |
| `weather` | string | `calm` \| `windy` \| `storm` |
| `traffic` | string | `low` \| `medium` \| `high` |

**Réponse 200**

| Champ | Type | Description |
|-------|------|-------------|
| `eta_predicted` | number | ETA en **heures** |
| `confidence_score` | number \| null | Confiance **0–1** (pas un pourcentage) |

## Intégration mock

Script simulant un appel depuis un autre microservice :

```bash
cd ai-eta-service
python scripts/mock_ship_client.py
```

Variable d’environnement optionnelle : `ETA_BASE_URL`.
