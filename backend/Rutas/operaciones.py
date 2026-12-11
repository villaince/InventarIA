from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError
from fastapi.responses import Response
from datetime import date
import csv, io, json
from Conexion.database import get_db
from Dependencias.auth import obtener_usuario_actual, requerir_roles
from Repositorios.operaciones import rows, one, write, audit, scope_s, scope_p
from Esquemas.operaciones import *
router=APIRouter(tags=['Inventario y operaciones'])
A=Depends(requerir_roles('ADMINISTRADOR'))
B=Depends(requerir_roles('ADMINISTRADOR','ACOPIO'))
C=Depends(requerir_roles('ADMINISTRADOR','AUTORIZADOR'))
R=Depends(requerir_roles('ADMINISTRADOR','ACOPIO','AUTORIZADOR'))
U=Depends(obtener_usuario_actual)
I=Depends(requerir_roles('INSTRUCTOR','APRENDIZ'))
D=Depends(get_db)
PUBLIC_USER='id,nombre,tipo_documento,numero_documento,correo,rol_id,activo,fecha_creacion'

@router.get('/roles')
def roles(u=A,db=D): return rows(db,'SELECT * FROM roles ORDER BY id')
@router.post('/usuarios',status_code=201)
def crear_usuario(b:UsuarioNuevo,u=A,db=D):
    return write(db,'WITH nuevo AS (INSERT INTO usuarios(nombre,tipo_documento,numero_documento,correo,contrasena_hash,rol_id) VALUES(:nombre,:tipo_documento,:numero_documento,:correo,crypt(:contrasena,gen_salt(\'bf\',12)),:rol_id) RETURNING '+PUBLIC_USER+'), log AS (INSERT INTO auditoria(usuario_id,accion,tabla,registro_id) SELECT :actor,\'CREAR\',\'usuarios\',id FROM nuevo) SELECT * FROM nuevo',actor=u.id,**b.model_dump())
@router.patch('/usuarios/{id}')
def estado_usuario(id:int,b:EstadoUsuario,u=A,db=D):
    if id==u.id and not b.activo: raise HTTPException(409,'No puede desactivar su propia cuenta')
    one(db,'SELECT id FROM usuarios WHERE id=:id',id=id)
    return write(db,'WITH cambio AS (UPDATE usuarios SET activo=:activo WHERE id=:id RETURNING '+PUBLIC_USER+'), log AS (INSERT INTO auditoria(usuario_id,accion,tabla,registro_id,detalles) SELECT :actor,\'ESTADO\',\'usuarios\',id,jsonb_build_object(\'activo\',activo) FROM cambio) SELECT * FROM cambio',id=id,activo=b.activo,actor=u.id)

def lista_catalogo(db,tabla): return rows(db,f'SELECT * FROM {tabla} ORDER BY id')
@router.get('/categorias')
def categorias(u=U,db=D): return lista_catalogo(db,'categorias')
@router.get('/ubicaciones')
def ubicaciones(u=U,db=D): return lista_catalogo(db,'ubicaciones')
@router.post('/categorias',status_code=201)
def crear_categoria(b:Catalogo,u=A,db=D): return write(db,'INSERT INTO categorias(nombre,descripcion) VALUES(:nombre,:descripcion) RETURNING *',**b.model_dump())
@router.post('/ubicaciones',status_code=201)
def crear_ubicacion(b:Catalogo,u=A,db=D): return write(db,'INSERT INTO ubicaciones(nombre,descripcion) VALUES(:nombre,:descripcion) RETURNING *',**b.model_dump())
@router.get('/fichas')
def fichas(u=U,db=D):
    if u.rol.nombre=='APRENDIZ': return rows(db,'SELECT f.* FROM fichas f JOIN aprendices_fichas a ON f.id=a.ficha_id WHERE a.aprendiz_id=:uid AND a.activo AND f.activo',uid=u.id)
    if u.rol.nombre=='INSTRUCTOR': return rows(db,'SELECT f.* FROM fichas f JOIN instructores_fichas a ON f.id=a.ficha_id WHERE a.instructor_id=:uid AND a.activo AND f.activo',uid=u.id)
    return lista_catalogo(db,'fichas')
@router.post('/fichas',status_code=201)
def crear_ficha(b:Ficha,u=A,db=D): return write(db,'INSERT INTO fichas(numero_ficha,programa) VALUES(:numero_ficha,:programa) RETURNING *',**b.model_dump())
def asignar(id,b,u,db,rol):
    uid=b.aprendiz_id if rol=='APRENDIZ' else b.instructor_id
    if not uid: raise HTTPException(422,'Identificador requerido')
    one(db,'SELECT u.id FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE u.id=:id AND r.nombre=:rol',id=uid,rol=rol)
    write(db,'SELECT asignar_usuario_ficha(:a,:u,:f,:v)',a=u.id,u=uid,f=id,v=b.activo)
    return {'ficha_id':id,'usuario_id':uid,'activo':b.activo}
@router.post('/fichas/{id}/aprendices',status_code=201)
def aprendiz(id:int,b:Asignacion,u=A,db=D): return asignar(id,b,u,db,'APRENDIZ')
@router.post('/fichas/{id}/instructores',status_code=201)
def instructor(id:int,b:Asignacion,u=A,db=D): return asignar(id,b,u,db,'INSTRUCTOR')
@router.get('/fichas/{id}/miembros')
def miembros(id:int,u=A,db=D):
    return rows(db,"SELECT u.id,u.nombre,'APRENDIZ' AS rol,a.activo FROM aprendices_fichas a JOIN usuarios u ON u.id=a.aprendiz_id WHERE a.ficha_id=:id UNION ALL SELECT u.id,u.nombre,'INSTRUCTOR',a.activo FROM instructores_fichas a JOIN usuarios u ON u.id=a.instructor_id WHERE a.ficha_id=:id",id=id)
CREACION_ELEMENTO = """
    SELECT 1 FROM auditoria a
    WHERE a.tabla = 'elementos' AND a.accion = 'CREAR'
      AND a.registro_id = e.id
"""
PERMISO_EDICION_ELEMENTO = f"""(
    EXISTS ({CREACION_ELEMENTO} AND a.usuario_id = :actor)
    OR (:es_admin AND NOT EXISTS ({CREACION_ELEMENTO}))
)"""

@router.get('/elementos')
def inventario(nombre:str='',categoria_id:int|None=None,ubicacion_id:int|None=None,u=U,db=D):
    campos_edicion = f", e.descripcion, e.categoria_id, {PERMISO_EDICION_ELEMENTO} AS puede_editar" if u.rol.nombre in ('ADMINISTRADOR', 'ACOPIO') else ""
    return rows(db, f"""
        SELECT v.* {campos_edicion}
        FROM v_inventario v JOIN elementos e ON e.id = v.elemento_id
        WHERE v.activo AND (lower(v.nombre) LIKE lower(:n) OR lower(v.codigo) LIKE lower(:n))
          AND (CAST(:c AS bigint) IS NULL OR e.categoria_id = :c)
          AND (CAST(:l AS bigint) IS NULL OR v.ubicacion_id = :l)
        ORDER BY v.nombre, v.ubicacion_id
    """, actor=u.id, es_admin=u.rol.nombre == 'ADMINISTRADOR', n='%'+nombre+'%', c=categoria_id, l=ubicacion_id)

@router.post('/elementos',status_code=201)
def elemento(b:Elemento,u=B,db=D):
    return write(db, """
        WITH nuevo AS (
            INSERT INTO elementos(codigo,nombre,descripcion,categoria_id,tipo,unidad_medida,stock_minimo)
            VALUES(:codigo,:nombre,:descripcion,:categoria_id,:tipo,:unidad_medida,:stock_minimo)
            RETURNING *
        ), log AS (
            INSERT INTO auditoria(usuario_id,accion,tabla,registro_id)
            SELECT :actor,'CREAR','elementos',id FROM nuevo
        )
        SELECT * FROM nuevo
    """, actor=u.id, **b.model_dump())

@router.put('/elementos/{id}')
def editar_elemento(id:int,b:ElementoEditable,u=B,db=D):
    resultado = write(db, f"""
        WITH editado AS (
            UPDATE elementos e
            SET codigo = :codigo, nombre = :nombre, descripcion = :descripcion,
                categoria_id = :categoria_id, stock_minimo = :stock_minimo
            WHERE e.id = :id AND {PERMISO_EDICION_ELEMENTO}
            RETURNING e.*
        ), log AS (
            INSERT INTO auditoria(usuario_id,accion,tabla,registro_id,detalles)
            SELECT :actor,'EDITAR','elementos',editado.id,to_jsonb(editado) FROM editado
        )
        SELECT * FROM editado
    """, id=id, actor=u.id, es_admin=u.rol.nombre == 'ADMINISTRADOR', **b.model_dump())
    if 'id' not in resultado:
        raise HTTPException(404, 'No se encontró un elemento editable con ese identificador.')
    return resultado
@router.get('/unidades')
def unidades(elemento_id:int|None=None,ubicacion_id:int|None=None,u=B,db=D):
    return rows(db,"SELECT ue.*,e.nombre FROM unidades_elemento ue JOIN elementos e ON e.id=ue.elemento_id WHERE (CAST(:e AS bigint) IS NULL OR ue.elemento_id=:e) AND (CAST(:l AS bigint) IS NULL OR ue.ubicacion_id=:l) ORDER BY ue.id",e=elemento_id,l=ubicacion_id)
@router.post('/movimientos/ingresos',status_code=201)
def ingreso(b:Ingreso,u=B,db=D):
    if b.cantidad is not None: return write(db,'SELECT registrar_ingreso_consumible(:e,:l,:c,:u,:p) AS id',e=b.elemento_id,l=b.ubicacion_id,c=b.cantidad,u=u.id,p=b.procedencia)
    return write(db,'SELECT registrar_ingreso_unidad(:e,:codigo,:serial,:l,:u,:p) AS id',e=b.elemento_id,codigo=b.codigo_inventario,serial=b.numero_serial,l=b.ubicacion_id,u=u.id,p=b.procedencia)
@router.post('/solicitudes',status_code=201)
def solicitud(b:Solicitud,u=I,db=D):
    return write(db,'SELECT crear_solicitud(:u,:f,:l,:t,:p,CAST(:d AS jsonb)) AS id',u=u.id,f=b.ficha_id,l=b.ubicacion_id,t=b.tipo,p=b.finalidad,d=json.dumps([x.model_dump(mode='json') for x in b.detalles]))
@router.get('/solicitudes')
def solicitudes(estado:str|None=None,ficha_id:int|None=None,tipo:str|None=None,u=U,db=D):
    return rows(db,'SELECT s.*,u.nombre AS solicitante,f.numero_ficha FROM solicitudes s JOIN usuarios u ON u.id=s.solicitante_id JOIN fichas f ON f.id=s.ficha_id WHERE '+scope_s(u)+ ' AND (CAST(:e AS text) IS NULL OR s.estado=:e) AND (CAST(:f AS bigint) IS NULL OR s.ficha_id=:f) AND (CAST(:t AS text) IS NULL OR s.tipo=:t) ORDER BY s.id DESC',uid=u.id,e=estado,f=ficha_id,t=tipo)
@router.get('/solicitudes/{id}')
def detalle_solicitud(id:int,u=U,db=D):
    s=one(db,'SELECT s.* FROM solicitudes s WHERE s.id=:id AND '+scope_s(u),id=id,uid=u.id)
    s['detalles']=rows(db,'SELECT d.*,e.nombre FROM detalle_solicitudes d JOIN elementos e ON e.id=d.elemento_id WHERE d.solicitud_id=:id',id=id); return s
@router.patch('/solicitudes/{id}/avalar')
def avalar(id:int,b:Decision,u=Depends(requerir_roles('INSTRUCTOR')),db=D):
    write(db,'SELECT avalar_solicitud(:id,:u,:a,:o)',id=id,u=u.id,a=b.aprobar,o=b.observaciones); return detalle_solicitud(id,u,db)
@router.patch('/solicitudes/{id}/autorizar')
def autorizar(id:int,b:Decision,u=C,db=D):
    write(db,'SELECT responder_solicitud(:id,:u,:a,:o)',id=id,u=u.id,a=b.aprobar,o=b.observaciones); return detalle_solicitud(id,u,db)
@router.patch('/solicitudes/{id}/cancelar')
def cancelar(id:int,u=I,db=D):
    write(db,'SELECT cancelar_solicitud(:id,:u)',id=id,u=u.id); return detalle_solicitud(id,u,db)
@router.post('/movimientos/salidas',status_code=201)
def consumo(b:Consumo,u=B,db=D):
    write(db,'SELECT entregar_consumo(:id,:u)',id=b.solicitud_id,u=u.id); return {'solicitud_id':b.solicitud_id,'estado':'ENTREGADA'}
@router.post('/prestamos',status_code=201)
def prestamo(b:Prestamo,u=B,db=D):
    s=one(db,'SELECT solicitante_id,autorizador_id FROM solicitudes WHERE id=:id',id=b.solicitud_id)
    return write(db,'SELECT registrar_prestamo(:r,:u,:a,:l,:f,CAST(:un AS bigint[]),:s,:o) AS id',r=s['solicitante_id'],u=u.id,a=s['autorizador_id'],l=b.ubicacion_destino_id,f=b.fecha_prevista,un=b.unidades,s=b.solicitud_id,o=b.observaciones)
@router.get('/prestamos')
def prestamos(estado:str|None=None,ficha_id:int|None=None,u=U,db=D):
    return rows(db,'SELECT p.*,us.nombre AS receptor,s.ficha_id FROM prestamos p LEFT JOIN solicitudes s ON s.id=p.solicitud_id JOIN usuarios us ON us.id=p.receptor_id WHERE '+scope_p(u)+' AND (CAST(:e AS text) IS NULL OR p.estado=:e) AND (CAST(:f AS bigint) IS NULL OR s.ficha_id=:f) ORDER BY p.id DESC',uid=u.id,e=estado,f=ficha_id)
@router.get('/prestamos/vencidos')
def vencidos(u=R,db=D): return rows(db,'SELECT * FROM v_prestamos_vencidos ORDER BY fecha_prevista_devolucion')
@router.get('/prestamos/{id}')
def detalle_prestamo(id:int,u=U,db=D):
    p=one(db,'SELECT p.* FROM prestamos p LEFT JOIN solicitudes s ON s.id=p.solicitud_id WHERE p.id=:id AND '+scope_p(u),id=id,uid=u.id)
    p['detalles']=rows(db,'SELECT d.*,ue.codigo_inventario,e.nombre,ue.estado FROM detalle_prestamos d JOIN unidades_elemento ue ON ue.id=d.unidad_elemento_id JOIN elementos e ON e.id=ue.elemento_id WHERE d.prestamo_id=:id',id=id); return p
@router.post('/prestamos/{id}/devoluciones',status_code=201)
def devolucion(id:int,b:Devolucion,u=B,db=D):
    one(db,'SELECT id FROM detalle_prestamos WHERE id=:d AND prestamo_id=:p',d=b.detalle_prestamo_id,p=id)
    return write(db,'SELECT registrar_devolucion(:d,:u,:l,:e,:o) AS id',d=b.detalle_prestamo_id,u=u.id,l=b.ubicacion_id,e=b.estado_fisico,o=b.observaciones)
@router.get('/mis-prestamos/alertas')
def alertas(u=I,db=D): return rows(db,"SELECT id,fecha_prevista_devolucion,fecha_prevista_devolucion<now() AS vencido FROM prestamos WHERE receptor_id=:u AND estado='PENDIENTE' AND fecha_prevista_devolucion <= now()+interval '3 days' ORDER BY fecha_prevista_devolucion",u=u.id)
@router.post('/prestamos/{id}/reportes-dano',status_code=201)
def reportar(id:int,b:Dano,u=I,db=D):
    d=one(db,'SELECT d.unidad_elemento_id FROM detalle_prestamos d JOIN prestamos p ON p.id=d.prestamo_id WHERE p.id=:p AND d.id=:d AND p.receptor_id=:u AND NOT d.resuelto',p=id,d=b.detalle_prestamo_id,u=u.id)
    return write(db,"INSERT INTO incidencias(unidad_elemento_id,tipo,descripcion,estado,reportado_por_id) VALUES(:e,'DANO',:d,'ABIERTA',:u) RETURNING *",e=d['unidad_elemento_id'],d=b.descripcion,u=u.id)
@router.get('/incidencias')
def incidencias(u=U,db=D):
    s='TRUE' if u.rol.nombre in ('ADMINISTRADOR','ACOPIO') else 'i.reportado_por_id=:u'
    return rows(db,'SELECT i.*,ue.codigo_inventario FROM incidencias i JOIN unidades_elemento ue ON ue.id=i.unidad_elemento_id WHERE '+s+' ORDER BY i.id DESC',u=u.id)
@router.patch('/incidencias/{id}/validar')
def validar_incidencia(id:int,b:Validacion,u=B,db=D):
    one(db,'SELECT id FROM incidencias WHERE id=:id',id=id)
    return write(db,"WITH cambio AS (UPDATE incidencias SET estado=:estado WHERE id=:id AND estado='ABIERTA' RETURNING *), log AS (INSERT INTO auditoria(usuario_id,accion,tabla,registro_id,detalles) SELECT :u,'VALIDAR','incidencias',id,jsonb_build_object('confirmar',CAST(:c AS boolean),'observaciones',CAST(:o AS text)) FROM cambio) SELECT * FROM cambio",id=id,estado='EN_REVISION' if b.confirmar else 'RESUELTA',u=u.id,c=b.confirmar,o=b.observaciones)
@router.post('/movimientos/traslados/autorizar',status_code=201)
def autorizar_traslado(b:Traslado,u=C,db=D):
    return write(db,"INSERT INTO auditoria(usuario_id,accion,tabla,registro_id,detalles) VALUES(:u,'AUTORIZAR_TRASLADO','movimientos',:r,CAST(:d AS jsonb)) RETURNING id AS autorizacion_id",u=u.id,r=b.unidad_id or b.elemento_id,d=b.model_dump_json())
@router.get('/movimientos/traslados/autorizaciones')
def autorizaciones(u=B,db=D):
    return rows(db,"SELECT a.id AS autorizacion_id,a.usuario_id,a.detalles,a.fecha FROM auditoria a WHERE a.accion='AUTORIZAR_TRASLADO' AND NOT EXISTS(SELECT 1 FROM auditoria b WHERE b.accion='EJECUTAR_TRASLADO' AND b.registro_id=a.id) ORDER BY a.id DESC")
@router.post('/movimientos/traslados',status_code=201)
def traslado(b:EjecutarTraslado,u=B,db=D):
    a=one(db,"SELECT * FROM auditoria WHERE id=:id AND accion='AUTORIZAR_TRASLADO' FOR UPDATE",id=b.autorizacion_id)
    if a['detalles']!=b.model_dump(mode='json',exclude={'autorizacion_id'}): raise HTTPException(409,'Los datos no coinciden con la autorización')
    if rows(db,"SELECT id FROM auditoria WHERE accion='EJECUTAR_TRASLADO' AND registro_id=:id",id=b.autorizacion_id): raise HTTPException(409,'Autorización ya utilizada')
    try:
        if b.unidad_id: result=one(db,'SELECT trasladar_unidad(:e,:d,:u,:a,:c) AS id',e=b.unidad_id,d=b.destino_id,u=u.id,a=a['usuario_id'],c=b.custodio_id)
        else: result=one(db,'SELECT trasladar_consumible(:e,:o,:d,:q,:u,:a,:c) AS id',e=b.elemento_id,o=b.origen_id,d=b.destino_id,q=b.cantidad,u=u.id,a=a['usuario_id'],c=b.custodio_id)
        audit(db,u.id,'EJECUTAR_TRASLADO','movimientos',b.autorizacion_id,{'movimiento_id':result['id']}); db.commit(); return result
    except DBAPIError as exc:
        db.rollback(); raise HTTPException(409,'Traslado rechazado por las reglas de inventario') from exc
@router.get('/elementos/{id}/historial')
def historial(id:int,u=R,db=D): return rows(db,'SELECT * FROM v_trazabilidad WHERE elemento_id=:id ORDER BY fecha_movimiento DESC',id=id)
@router.get('/movimientos')
def movimientos(u=R,db=D): return rows(db,'SELECT * FROM v_trazabilidad ORDER BY fecha_movimiento DESC LIMIT 200')
@router.get('/dashboard')
def dashboard(u=U,db=D):
    if u.rol.nombre in ('ADMINISTRADOR','ACOPIO','AUTORIZADOR'): return one(db,'SELECT * FROM v_dashboard')
    return {'solicitudes_pendientes':len(solicitudes(estado='PENDIENTE',u=u,db=db)), 'prestamos_pendientes':len(prestamos(estado='PENDIENTE',u=u,db=db)),'prestamos_propios_proximos':len(alertas(u,db))}
@router.get('/reportes/consumos')
def reporte(desde:date|None=None,hasta:date|None=None,ubicacion_id:int|None=None,formato:str='csv',u=R,db=D):
    if formato!='csv': raise HTTPException(422,'Formato disponible: csv (compatible con Excel)')
    if desde is not None and hasta is not None and desde > hasta:
        raise HTTPException(422, 'La fecha inicial debe ser anterior o igual a la fecha final.')
    datos=rows(db,'SELECT v.* FROM v_reporte_consumos v JOIN movimientos m ON m.id=v.movimiento_id WHERE (CAST(:d AS date) IS NULL OR v.fecha_movimiento::date>=:d) AND (CAST(:h AS date) IS NULL OR v.fecha_movimiento::date<=:h) AND (CAST(:l AS bigint) IS NULL OR m.ubicacion_origen_id=:l) ORDER BY v.fecha_movimiento DESC',d=desde,h=hasta,l=ubicacion_id)
    out=io.StringIO(); cols=list(datos[0]) if datos else ['movimiento_id','fecha_movimiento','codigo','nombre','unidad_medida','cantidad','numero_ficha','programa','ubicacion','finalidad','solicitante','entregador','autorizador']; w=csv.DictWriter(out,fieldnames=cols); w.writeheader()
    for r in datos: w.writerow({k: "'"+v if isinstance(v,str) and v.lstrip().startswith(('=','+','-','@')) else v for k,v in r.items()})
    return Response('\ufeff'+out.getvalue(),media_type='text/csv; charset=utf-8',headers={'Content-Disposition':'attachment; filename=consumos.csv'})

@router.post('/ia/consulta')
def inteligencia(b:Pregunta,u=U,db=D):
    from InteligenciaArtificial.asistente import consultar
    return consultar(db,u,b.pregunta)
