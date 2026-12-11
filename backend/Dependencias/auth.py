from dataclasses import dataclass
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from Conexion.database import get_db
from Modelos.usuarios import Usuario
from Repositorios import usuarios as repo
from Servicios.auth import ROLES_VALIDOS
from Utilidades.seguridad import leer_token

bearer = HTTPBearer(auto_error=False)

@dataclass
class Sesion:
    usuario: Usuario
    jti: str

def obtener_sesion(credenciales: HTTPAuthorizationCredentials | None = Depends(bearer),
                   db: Session = Depends(get_db)) -> Sesion:
    error = HTTPException(401, "Sesión inválida o expirada", headers={"WWW-Authenticate": "Bearer"})
    if not credenciales:
        raise error
    datos = leer_token(credenciales.credentials)
    usuario = repo.por_id(db, int(datos["sub"]))
    if not usuario or not usuario.activo or usuario.rol.nombre not in ROLES_VALIDOS or usuario.rol.nombre != datos["rol"]:
        raise error
    if repo.token_revocado(db, usuario.id, datos["jti"]):
        raise error
    return Sesion(usuario, datos["jti"])

def obtener_usuario_actual(sesion: Sesion = Depends(obtener_sesion)) -> Usuario:
    return sesion.usuario

def requerir_roles(*roles: str):
    def validar(usuario: Usuario = Depends(obtener_usuario_actual)) -> Usuario:
        if usuario.rol.nombre not in roles:
            raise HTTPException(403, "No tienes permisos para esta acción")
        return usuario
    return validar
