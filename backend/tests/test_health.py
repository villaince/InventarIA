from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "inventra-ai"}

def test_root():
    assert client.get("/").json()["docs"] == "/docs"

def test_db_unavailable(monkeypatch):
    def fail():
        raise RuntimeError("test")
    monkeypatch.setattr("Rutas.health.get_engine", fail)
    response = client.get("/health/db")
    assert response.status_code == 503
    assert response.json()["detail"] == "Base de datos no disponible"
