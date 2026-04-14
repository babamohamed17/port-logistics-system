from fastapi.testclient import TestClient

from app.main import app, startup


def test_health_endpoint() -> None:
    startup()
    client = TestClient(app)
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["model_loaded"] is True


def test_predict_eta_success() -> None:
    startup()
    client = TestClient(app)
    payload = {
        "distance": 1200,
        "speed": 30,
        "weather": "calm",
        "traffic": "medium",
    }
    response = client.post("/predict-eta", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "eta_predicted" in data
    assert data["eta_predicted"] > 0
    assert "confidence_score" in data
    assert 0 <= data["confidence_score"] <= 1


def test_predict_eta_validation_error() -> None:
    startup()
    client = TestClient(app)
    response = client.post(
        "/predict-eta",
        json={"distance": -20, "speed": 30, "weather": "calm", "traffic": "medium"},
    )
    assert response.status_code == 422


def test_openapi_json_lists_predict_eta() -> None:
    startup()
    client = TestClient(app)
    response = client.get("/openapi.json")
    assert response.status_code == 200
    data = response.json()
    assert "/predict-eta" in data.get("paths", {})


def test_predict_eta_sets_process_time_header() -> None:
    startup()
    client = TestClient(app)
    response = client.post(
        "/predict-eta",
        json={
            "distance": 1200,
            "speed": 30,
            "weather": "calm",
            "traffic": "medium",
        },
    )
    assert response.status_code == 200
    assert "X-Process-Time-Ms" in response.headers
    ms = int(response.headers["X-Process-Time-Ms"])
    assert ms >= 0
    assert ms < 2000
