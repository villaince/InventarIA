from datetime import datetime, timedelta, timezone
from uuid import uuid4, UUID
import jwt
from fastapi import HTTPException
from Configuracion.settings import get_settings

DURACION = 3600
EMISOR = "inventra-ai"
AUDIENCIA = "inventra-ai-api"

def secreto() -> str:
    valor = get_settings().jwt_secret
    if len(valor.encode("utf-8")) < 32:
        raise HTTPException(503, "JWT_SECRET debe configurarse con al menos 32 bytes")
    return valor

def crear_token(usuario_id: int, rol: str) -> str:
    ahora = datetime.now(timezone.utc)
    return jwt.encode({"sub": str(usuario_id), "rol": rol, "jti": str(uuid4()), "iat": ahora,
                       "exp": ahora + timedelta(seconds=DURACION), "iss": EMISOR, "aud": AUDIENCIA},
                      secreto(), algorithm="HS256")

def leer_token(token: str) -> dict:
    clave = secreto()
    try:
        datos = jwt.decode(token, clave, algorithms=["HS256"], issuer=EMISOR, audience=AUDIENCIA,
                           options={"require": ["sub", "rol", "jti", "iat", "exp", "iss", "aud"]})
        if not isinstance(datos["sub"], str) or not datos["sub"].isdigit() or not 0 < int(datos["sub"]) < 2**63:
            raise ValueError("sub inválido")
        UUID(datos["jti"])
        return datos
    except (jwt.InvalidTokenError, ValueError, TypeError, AttributeError) as exc:
        raise HTTPException(401, "Token inválido o expirado", headers={"WWW-Authenticate": "Bearer"}) from exc
