from hmac import compare_digest
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from Modelos.usuarios import Usuario, Auditoria

# Hash bcrypt de respaldo para evitar omitir el cálculo cuando no existe el correo.
HASH_RESPALDO = "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxbBbdgDz.V8Eq7YfCWci2Pr26u"

def por_correo(db: Session, correo: str):
    return db.scalar(select(Usuario).where(Usuario.correo == correo))

def por_id(db: Session, usuario_id: int):
    return db.get(Usuario, usuario_id)

def verificar_contrasena(db: Session, contrasena: str, hash_guardado: str | None) -> bool:
    objetivo = hash_guardado or HASH_RESPALDO
    # pgcrypto ya está instalado por el script oficial; admite el hash bf existente.
    calculado = db.scalar(select(func.crypt(contrasena, objetivo)))
    return bool(hash_guardado and calculado and compare_digest(calculado, objetivo))

def token_revocado(db: Session, usuario_id: int, jti: str) -> bool:
    consulta = select(Auditoria.id).where(
        Auditoria.usuario_id == usuario_id, Auditoria.accion == "LOGOUT",
        Auditoria.tabla == "auth", Auditoria.detalles["jti"].as_string() == jti
    ).limit(1)
    return db.scalar(consulta) is not None

def revocar_token(db: Session, usuario_id: int, jti: str):
    db.add(Auditoria(usuario_id=usuario_id, accion="LOGOUT", tabla="auth", registro_id=usuario_id, detalles={"jti": jti}))
    db.commit()

def listar(db: Session, offset: int, limite: int):
    return db.scalars(select(Usuario).order_by(Usuario.id).offset(offset).limit(limite)).all()
