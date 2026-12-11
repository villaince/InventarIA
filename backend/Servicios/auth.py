from fastapi import HTTPException
from sqlalchemy.orm import Session
from Repositorios import usuarios as repo
from Esquemas.auth import LoginEntrada, TokenSalida, UsuarioSalida
from Utilidades.seguridad import crear_token, DURACION

ROLES_VALIDOS = {"ADMINISTRADOR", "ACOPIO", "AUTORIZADOR", "INSTRUCTOR", "APRENDIZ"}

def perfil(usuario) -> UsuarioSalida:
    return UsuarioSalida(id=usuario.id, nombre=usuario.nombre, correo=usuario.correo,
                         rol_id=usuario.rol_id, rol=usuario.rol.nombre, activo=usuario.activo)

def iniciar_sesion(db: Session, entrada: LoginEntrada) -> TokenSalida:
    usuario = repo.por_correo(db, entrada.correo)
    valido = repo.verificar_contrasena(db, entrada.contrasena, usuario.contrasena_hash if usuario else None)
    if not usuario or not valido or not usuario.activo or usuario.rol.nombre not in ROLES_VALIDOS:
        raise HTTPException(401, "Credenciales inválidas", headers={"WWW-Authenticate": "Bearer"})
    return TokenSalida(access_token=crear_token(usuario.id, usuario.rol.nombre),
                       expires_in=DURACION, usuario=perfil(usuario))
