from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from Conexion.database import get_db
from Dependencias.auth import obtener_sesion, Sesion
from Esquemas.auth import LoginEntrada, TokenSalida, UsuarioSalida
from Servicios.auth import iniciar_sesion, perfil
from Repositorios import usuarios as repo

router = APIRouter(prefix="/auth", tags=["Autenticación"])

@router.post("/login", response_model=TokenSalida)
def login(entrada: LoginEntrada, db: Session = Depends(get_db)):
    return iniciar_sesion(db, entrada)

@router.get("/me", response_model=UsuarioSalida)
def me(sesion: Sesion = Depends(obtener_sesion)):
    return perfil(sesion.usuario)

@router.post("/logout", status_code=204, response_class=Response)
def logout(sesion: Sesion = Depends(obtener_sesion), db: Session = Depends(get_db)):
    repo.revocar_token(db, sesion.usuario.id, sesion.jti)
    return Response(status_code=204)
