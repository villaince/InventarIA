from datetime import datetime
from decimal import Decimal
from typing import Literal, Annotated
from pydantic import BaseModel, Field, StringConstraints, field_validator, model_validator
from Esquemas.auth import LoginEntrada
ID=Annotated[int,Field(gt=0,lt=2**63)]
Cantidad=Annotated[Decimal,Field(gt=0,max_digits=12,decimal_places=2,allow_inf_nan=False)]
Nombre=Annotated[str,StringConstraints(strip_whitespace=True,min_length=1,max_length=150)]
Texto=Annotated[str,StringConstraints(strip_whitespace=True,min_length=1,max_length=1000)]
class Catalogo(BaseModel):
    nombre: Annotated[str,StringConstraints(strip_whitespace=True,min_length=1,max_length=100)]
    descripcion: str|None=None
class Ficha(BaseModel):
    numero_ficha: Annotated[str,StringConstraints(strip_whitespace=True,min_length=1,max_length=30)]
    programa: Nombre
class UsuarioNuevo(LoginEntrada):
    nombre: Nombre
    tipo_documento: str=Field(min_length=1,max_length=20)
    numero_documento: str=Field(min_length=1,max_length=30)
    rol_id: ID
    @field_validator('contrasena')
    @classmethod
    def longitud(cls,v):
        if len(v)<8: raise ValueError('Mínimo 8 caracteres')
        return v
class EstadoUsuario(BaseModel):
    activo: bool
class Asignacion(BaseModel):
    aprendiz_id: ID|None=None
    instructor_id: ID|None=None
    activo: bool=True
class ElementoEditable(BaseModel):
    codigo: Annotated[str,StringConstraints(strip_whitespace=True,min_length=1,max_length=50)]
    nombre: Nombre
    descripcion: str|None=None
    categoria_id: ID
    stock_minimo: Decimal=Field(default=0,ge=0,max_digits=12,decimal_places=2,allow_inf_nan=False)
class Elemento(ElementoEditable):
    tipo: Literal['CONSUMIBLE','RETORNABLE']
    unidad_medida: str=Field(default='unidad',min_length=1,max_length=30)
class Ingreso(BaseModel):
    elemento_id: ID
    ubicacion_id: ID
    procedencia: Texto
    cantidad: Cantidad|None=None
    codigo_inventario: str|None=Field(default=None,min_length=1,max_length=50)
    numero_serial: str|None=Field(default=None,max_length=100)
    @model_validator(mode='after')
    def validar(self):
        if (self.cantidad is None)==(self.codigo_inventario is None): raise ValueError('Indique cantidad o código individual, no ambos')
        return self
class Detalle(BaseModel):
    elemento_id: ID
    cantidad: Cantidad
class Solicitud(BaseModel):
    ficha_id: ID
    ubicacion_id: ID
    tipo: Literal['CONSUMO','PRESTAMO']
    finalidad: Texto
    detalles: list[Detalle]=Field(min_length=1,max_length=50)
class Decision(BaseModel):
    aprobar: bool
    observaciones: str|None=None
class Consumo(BaseModel):
    solicitud_id: ID
class Prestamo(BaseModel):
    solicitud_id: ID
    unidades: list[ID]=Field(min_length=1,max_length=100)
    ubicacion_destino_id: ID
    fecha_prevista: datetime
    observaciones: str|None=None
    @field_validator('fecha_prevista')
    @classmethod
    def zona(cls,v):
        if v.tzinfo is None: raise ValueError('Incluya zona horaria')
        return v
class Devolucion(BaseModel):
    detalle_prestamo_id: ID
    ubicacion_id: ID|None=None
    estado_fisico: Literal['DISPONIBLE','DANADO','PERDIDO']
    observaciones: str|None=None
class Traslado(BaseModel):
    unidad_id: ID|None=None
    elemento_id: ID|None=None
    origen_id: ID|None=None
    destino_id: ID
    cantidad: Cantidad|None=None
    custodio_id: ID
    @model_validator(mode='after')
    def validar(self):
        if self.unidad_id is None and not (self.elemento_id and self.origen_id and self.cantidad): raise ValueError('Indique unidad o elemento, origen y cantidad')
        if self.unidad_id is not None and any(v is not None for v in (self.elemento_id,self.origen_id,self.cantidad)): raise ValueError('No mezclar unidad y consumible')
        return self
class EjecutarTraslado(Traslado):
    autorizacion_id: ID
class Dano(BaseModel):
    detalle_prestamo_id: ID
    descripcion: Texto
class Validacion(BaseModel):
    confirmar: bool
    observaciones: str|None=None
class Pregunta(BaseModel):
    pregunta: Annotated[str,StringConstraints(strip_whitespace=True,min_length=2,max_length=500)]
