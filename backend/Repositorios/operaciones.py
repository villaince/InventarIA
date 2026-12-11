"""Consultas parametrizadas y operaciones transaccionales del MVP."""
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError
from fastapi import HTTPException
import json

def rows(db, sql, **params):
    return [dict(r) for r in db.execute(text(sql), params).mappings()]

def one(db, sql, **params):
    result = rows(db, sql, **params)
    if not result:
        raise HTTPException(404, 'Registro no encontrado')
    return result[0]

def write(db, sql, **params):
    try:
        result = db.execute(text(sql), params)
        data = [dict(r) for r in result.mappings()] if result.returns_rows else []
        db.commit()
        return data[0] if data else {'ok': True}
    except DBAPIError as exc:
        db.rollback()
        state = getattr(exc.orig, 'sqlstate', '') or ''
        if state == '42501':
            raise HTTPException(403, 'Operación no permitida') from exc
        if state.startswith(('22','23','40')) or state == 'P0001':
            msg = getattr(getattr(exc.orig,'diag',None),'message_primary',None) if state == 'P0001' else None
            raise HTTPException(409, msg or 'Datos duplicados, inválidos o en conflicto') from exc
        raise HTTPException(503, 'No fue posible completar la operación en PostgreSQL') from exc

def audit(db, actor, action, table, record, details=None):
    db.execute(text('INSERT INTO auditoria(usuario_id,accion,tabla,registro_id,detalles) VALUES(:u,:a,:t,:r,CAST(:d AS jsonb))'), dict(u=actor,a=action,t=table,r=record,d=json.dumps(details or {})))

def aprendiz_de_ficha(ficha, usuario):
    return f"""EXISTS (
        SELECT 1
        FROM instructores_fichas i
        JOIN fichas f ON f.id = i.ficha_id
        JOIN usuarios aprendiz ON aprendiz.id = {usuario}
        JOIN roles r ON r.id = aprendiz.rol_id
        WHERE i.instructor_id = :uid AND i.activo AND f.activo
          AND i.ficha_id = {ficha} AND r.nombre = 'APRENDIZ'
    )"""

def scope_s(u, alias='s'):
    if u.rol.nombre == 'APRENDIZ':
        return f'{alias}.solicitante_id=:uid'
    if u.rol.nombre == 'INSTRUCTOR':
        return f"({alias}.solicitante_id=:uid OR {aprendiz_de_ficha(f'{alias}.ficha_id', f'{alias}.solicitante_id')})"
    return 'TRUE'

def scope_p(u):
    if u.rol.nombre == 'APRENDIZ': return 'p.receptor_id=:uid'
    if u.rol.nombre == 'INSTRUCTOR':
        return f"(p.receptor_id=:uid OR {aprendiz_de_ficha('s.ficha_id', 'p.receptor_id')})"
    return 'TRUE'
