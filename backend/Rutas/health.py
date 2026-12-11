from fastapi import APIRouter, HTTPException
from sqlalchemy import text
from Conexion.database import get_engine

router = APIRouter(tags=["Estado"])

@router.get("/health")
def health():
    return {"status": "ok", "service": "inventra-ai"}

@router.get("/health/db")
def health_db():
    try:
        with get_engine().connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Base de datos no disponible") from exc
    return {"status": "ok", "database": "connected"}
