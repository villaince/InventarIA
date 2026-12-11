"""PC-07: rutas y permisos con SQLite de prueba; pgcrypto se simula."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from Conexion.database import Base, get_db
from Configuracion.settings import get_settings
from Modelos.usuarios import Rol, Usuario, Auditoria
from main import app
from Utilidades.seguridad import crear_token
from Repositorios import usuarios as repo

ROLES = ["ADMINISTRADOR", "ACOPIO", "AUTORIZADOR", "INSTRUCTOR", "APRENDIZ"]

@pytest.fixture
def entorno(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        for i, rol in enumerate(ROLES, 1):
            db.add(Rol(id=i, nombre=rol))
            db.add(Usuario(id=i, nombre=rol, tipo_documento="CC", numero_documento=str(i),
                           correo=f"{rol.lower()}@inventra.test", contrasena_hash="simulado", rol_id=i, activo=True))
        db.commit()
    def override_db():
        with Session(engine) as db:
            yield db
    monkeypatch.setattr(get_settings(), "jwt_secret", "x"*64)
    monkeypatch.setattr(repo, "verificar_contrasena", lambda db, clave, h: clave == "demo" and h == "simulado")
    app.dependency_overrides[get_db] = override_db
    yield TestClient(app), engine
    app.dependency_overrides.clear()
    engine.dispose()

def login(c, rol="ADMINISTRADOR", clave="demo"):
    return c.post("/auth/login", json={"correo": f"{rol.lower()}@inventra.test", "contrasena": clave})

def bearer(token):
    return {"Authorization": "Bearer " + token}

@pytest.mark.parametrize("rol", ROLES)
def test_login_cinco_roles(entorno, rol):
    c, _ = entorno
    r = login(c, rol)
    assert r.status_code == 200
    assert r.json()["usuario"]["rol"] == rol
    assert "contrasena_hash" not in r.text
    assert c.get("/auth/me", headers=bearer(r.json()["access_token"])).json()["rol"] == rol

def test_login_erroneo(entorno):
    c, _ = entorno
    assert login(c, clave="incorrecta").status_code == 401
    assert login(c, "DESCONOCIDO").status_code == 401

@pytest.mark.parametrize("rol", ROLES[1:])
def test_403(entorno, rol):
    c, _ = entorno
    token = login(c, rol).json()["access_token"]
    assert c.get("/usuarios", headers=bearer(token)).status_code == 403

def test_admin_lista(entorno):
    c, _ = entorno
    token = login(c).json()["access_token"]
    r = c.get("/usuarios", headers=bearer(token))
    assert r.status_code == 200 and len(r.json()) == 5
    assert "contrasena_hash" not in r.text

def test_logout_persistente(entorno):
    c, engine = entorno
    token = login(c).json()["access_token"]
    otro = login(c).json()["access_token"]
    assert c.post("/auth/logout", headers=bearer(token)).status_code == 204
    assert c.get("/auth/me", headers=bearer(token)).status_code == 401
    assert c.get("/auth/me", headers=bearer(otro)).status_code == 200
    with Session(engine) as db:
        assert db.scalar(select(Auditoria)).accion == "LOGOUT"

def test_inactivo(entorno):
    c, engine = entorno
    token = login(c).json()["access_token"]
    with Session(engine) as db:
        db.get(Usuario, 1).activo = False
        db.commit()
    assert login(c).status_code == 401
    assert c.get("/auth/me", headers=bearer(token)).status_code == 401

def test_401(entorno):
    c, _ = entorno
    assert c.get("/auth/me").status_code == 401
    assert c.get("/auth/me", headers=bearer("falso")).status_code == 401

def test_rol_cambiado(entorno):
    c, engine = entorno
    token = login(c).json()["access_token"]
    with Session(engine) as db:
        db.get(Usuario, 1).rol_id = 4
        db.commit()
    assert c.get("/usuarios", headers=bearer(token)).status_code == 401

def test_validacion_no_expone_clave(entorno):
    c, _ = entorno
    clave = "z"*73
    r = login(c, clave=clave)
    assert r.status_code == 422 and clave not in r.text
