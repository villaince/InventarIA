from pydantic import BaseModel, Field, field_validator

class LoginEntrada(BaseModel):
    correo: str = Field(min_length=3, max_length=150)
    contrasena: str = Field(min_length=1, max_length=72)

    @field_validator("correo")
    @classmethod
    def normalizar_correo(cls, valor: str) -> str:
        valor = valor.strip().lower()
        if valor.count("@") != 1 or any(c.isspace() for c in valor) or not all(valor.split("@")):
            raise ValueError("Correo inválido")
        return valor

    @field_validator("contrasena")
    @classmethod
    def validar_contrasena(cls, valor: str) -> str:
        if len(valor.encode("utf-8")) > 72 or "\x00" in valor:
            raise ValueError("Contraseña inválida")
        return valor

class UsuarioSalida(BaseModel):
    id: int
    nombre: str
    correo: str
    rol_id: int
    rol: str
    activo: bool

class TokenSalida(BaseModel):
    access_token: str
    token_type: str = "Bearer"
    expires_in: int
    usuario: UsuarioSalida
