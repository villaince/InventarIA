from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from Conexion.database import get_db
from Dependencias.auth import requerir_roles
from Esquemas.auth import UsuarioSalida
from Servicios.auth import perfil
from Repositorios import usuarios as repo

router = APIRouter(prefix="/usuarios", tags=["Usuarios"], dependencies=[Depends(requerir_roles("ADMINISTRADOR"))])

@router.get("", response_model=list[UsuarioSalida])
def consultar_usuarios(offset: int = Query(0, ge=0), limite: int = Query(100, ge=1, le=200), db: Session = Depends(get_db)):
    return [perfil(u) for u in repo.listar(db, offset, limite)]
