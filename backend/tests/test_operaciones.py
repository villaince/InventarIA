"""Pruebas de contratos y permisos; no reemplazan las pruebas PostgreSQL."""
from tests.test_auth import entorno, login, bearer
from Repositorios.operaciones import scope_s, scope_p
from Esquemas.operaciones import Solicitud, Ingreso, Prestamo
from types import SimpleNamespace
from pydantic import ValidationError
from sqlalchemy import text
from Configuracion.settings import get_settings
from InteligenciaArtificial import asistente
import pytest

def test_aprendiz_no_autoriza(entorno):
    c,_=entorno; h=bearer(login(c,'APRENDIZ').json()['access_token'])
    assert c.patch('/solicitudes/1/autorizar',headers=h,json={'aprobar':True}).status_code==403
    assert c.patch('/solicitudes/1/avalar',headers=h,json={'aprobar':True}).status_code==403
    assert c.post('/prestamos/1/devoluciones',headers=h,json={'detalle_prestamo_id':1,'ubicacion_id':1,'estado_fisico':'DISPONIBLE'}).status_code==403

def test_instructor_no_entrega(entorno):
    c,_=entorno; h=bearer(login(c,'INSTRUCTOR').json()['access_token'])
    assert c.post('/movimientos/salidas',headers=h,json={'solicitud_id':1}).status_code==403
    assert c.post('/movimientos/traslados/autorizar',headers=h,json={'unidad_id':1,'destino_id':2,'custodio_id':1}).status_code==403

def test_acopio_no_autoriza(entorno):
    c,_=entorno; h=bearer(login(c,'ACOPIO').json()['access_token'])
    assert c.patch('/solicitudes/1/autorizar',headers=h,json={'aprobar':True}).status_code==403

def test_sin_token(entorno):
    c,_=entorno
    for ruta in ('/elementos','/solicitudes','/prestamos','/dashboard','/reportes/consumos'):
        assert c.get(ruta).status_code==401

def test_cantidad_negativa(entorno):
    c,_=entorno; h=bearer(login(c,'APRENDIZ').json()['access_token'])
    assert c.post('/solicitudes',headers=h,json={'ficha_id':1,'ubicacion_id':1,'tipo':'CONSUMO','finalidad':'Práctica','detalles':[{'elemento_id':1,'cantidad':-1}]}).status_code==422

def test_ingreso_ambiguo():
    with pytest.raises(ValidationError): Ingreso(elemento_id=1,ubicacion_id=1,procedencia='demo',cantidad=1,codigo_inventario='X')

def test_ambito():
    a=SimpleNamespace(rol=SimpleNamespace(nombre='APRENDIZ'))
    i=SimpleNamespace(rol=SimpleNamespace(nombre='INSTRUCTOR'))
    assert scope_s(a)=='s.solicitante_id=:uid'
    assert scope_p(a)=='p.receptor_id=:uid'
    assert 'i.instructor_id = :uid' in scope_s(i)
    assert 'i.activo' in scope_p(i)

def test_api_contratos(entorno):
    c,_=entorno; paths=c.get('/openapi.json').json()['paths']
    for ruta in ('/auth/login','/usuarios','/elementos','/solicitudes/{id}/avalar','/prestamos/{id}/devoluciones','/movimientos/traslados','/ia/consulta'):
        assert ruta in paths


@pytest.mark.parametrize('cantidad', [5, 6])
def test_asistente_stock_bajo_responde_segun_el_saldo_total(entorno, monkeypatch, cantidad):
    cliente, motor = entorno
    monkeypatch.setattr(get_settings(), 'gemini_api_key', 'configurada-para-la-prueba')

    def gemini_no_debe_intervenir(*args, **kwargs):
        pytest.fail('La respuesta de stock bajo debe salir de SQL.')

    monkeypatch.setattr(asistente.httpx, 'post', gemini_no_debe_intervenir)
    with motor.begin() as db:
        db.execute(text("""
            CREATE TABLE v_inventario (
                codigo TEXT, nombre TEXT, unidad_medida TEXT, cantidad_disponible NUMERIC,
                stock_minimo NUMERIC, activo BOOLEAN, tipo TEXT
            )
        """))
        db.execute(text("""
            INSERT INTO v_inventario VALUES
                ('A01', 'Cable', 'metros', 2, 5, TRUE, 'CONSUMIBLE'),
                ('A01', 'Cable', 'metros', :resto, 5, TRUE, 'CONSUMIBLE'),
                ('A02', 'Tornillo', 'unidad', 0, 0, TRUE, 'CONSUMIBLE'),
                ('A03', 'Taladro', 'unidad', 0, 5, TRUE, 'RETORNABLE'),
                ('A04', 'Cinta', 'unidad', 0, 5, FALSE, 'CONSUMIBLE')
        """), {'resto': cantidad - 2})

    token = login(cliente, 'INSTRUCTOR').json()['access_token']
    resultado = cliente.post('/ia/consulta', headers=bearer(token), json={
        'pregunta': '¿Qué materiales están por agotarse?',
    })

    assert resultado.status_code == 200
    respuesta = resultado.json()
    assert respuesta['fuente'] == 'Consulta SQL de inventario'
    if cantidad == 5:
        assert respuesta['datos'] == [{
            'codigo': 'A01', 'nombre': 'Cable', 'unidad_medida': 'metros',
            'disponible': 5, 'minimo': 5,
        }]
    else:
        assert respuesta['datos'] == []
        assert respuesta['respuesta'].startswith('Ningún material consumible')


def test_reporte_rechaza_intervalo_invertido(entorno):
    cliente, _ = entorno
    h = bearer(login(cliente, 'AUTORIZADOR').json()['access_token'])
    respuesta = cliente.get('/reportes/consumos', headers=h, params={
        'desde': '2026-12-15', 'hasta': '2026-12-14',
    })
    assert respuesta.status_code == 422
    assert 'fecha inicial' in respuesta.json()['detail']


@pytest.mark.parametrize('cantidad', [0, 1, 2])
def test_asistente_equipos_danados_muestra_solo_coincidencias(entorno, monkeypatch, cantidad):
    cliente, motor = entorno
    monkeypatch.setattr(get_settings(), 'gemini_api_key', 'configurada-para-la-prueba')

    def gemini_no_debe_intervenir(*args, **kwargs):
        pytest.fail('La respuesta sobre equipos dañados debe salir de SQL.')

    monkeypatch.setattr(asistente.httpx, 'post', gemini_no_debe_intervenir)
    with motor.begin() as db:
        db.execute(text("""
            CREATE TABLE v_inventario (
                codigo TEXT, nombre TEXT, ubicacion TEXT, cantidad_danada INTEGER, activo BOOLEAN, tipo TEXT
            )
        """))
        db.execute(text("""
            INSERT INTO v_inventario VALUES
                ('EQ-001', 'Portátil', 'Acopio', :cantidad, TRUE, 'RETORNABLE'),
                ('EQ-001', 'Portátil', 'Taller', 0, TRUE, 'RETORNABLE'),
                ('EQ-002', 'Taladro', 'Acopio', 3, FALSE, 'RETORNABLE'),
                ('MT-001', 'Cable', 'Acopio', 0, TRUE, 'CONSUMIBLE')
        """), {'cantidad': cantidad})

    h = bearer(login(cliente, 'INSTRUCTOR').json()['access_token'])
    respuesta = cliente.post('/ia/consulta', headers=h, json={'pregunta': '¿Qué equipos están dañados?'})
    assert respuesta.status_code == 200
    resultado = respuesta.json()
    assert resultado['fuente'] == 'Consulta SQL de inventario'
    if cantidad:
        assert resultado['datos'] == [{
            'codigo': 'EQ-001', 'nombre': 'Portátil', 'ubicacion': 'Acopio', 'cantidad_danada': cantidad,
        }]
        assert resultado['respuesta'].startswith(f'Hay {cantidad} unidad')
    else:
        assert resultado['datos'] == []
        assert resultado['respuesta'].startswith('No hay equipos registrados como dañados')


@pytest.mark.parametrize('semanas, estimacion', [([5, 6, 8, 9], 7), ([5, 6, 8], None)])
def test_prediccion_por_material_con_y_sin_historial(entorno, monkeypatch, semanas, estimacion):
    cliente, _ = entorno

    def consumos_autorizados(db, consulta, **parametros):
        assert 'aprendiz.id = s.solicitante_id' in consulta
        assert (parametros['hoy'] - parametros['inicio']).days == 28
        return [
            {'codigo': 'MT-001', 'nombre': 'Cable', 'unidad_medida': 'metro', 'semanas': semanas},
            {'codigo': 'MT-002', 'nombre': 'Tornillo', 'unidad_medida': 'unidad', 'semanas': [15] * 4},
        ]

    monkeypatch.setattr(asistente, 'rows', consumos_autorizados)
    h = bearer(login(cliente, 'INSTRUCTOR').json()['access_token'])
    respuesta = cliente.post('/ia/consulta', headers=h, json={
        'pregunta': 'Predice el consumo de MT-001 para la próxima semana',
    })
    assert respuesta.status_code == 200
    datos = respuesta.json()
    if estimacion is None:
        assert not datos['datos']
        assert 'historial autorizado suficiente' in datos['respuesta']
    else:
        assert 'promedio' in datos['respuesta']
        assert datos['datos'] == [{
            'codigo': 'MT-001', 'material': 'Cable', 'unidad': 'metro', 'estimacion': estimacion,
            'minimo_observado': 5, 'maximo_observado': 9, 'totales_semanales': '5 / 6 / 8 / 9',
        }]


def test_instructor_no_consulta_otro_instructor_de_la_misma_ficha(entorno):
    cliente, motor = entorno
    h = bearer(login(cliente, 'INSTRUCTOR').json()['access_token'])
    with motor.begin() as db:
        for sentencia in [
            'CREATE TABLE fichas (id INTEGER, activo BOOLEAN, numero_ficha TEXT)',
            'CREATE TABLE instructores_fichas (instructor_id INTEGER, ficha_id INTEGER, activo BOOLEAN)',
            'CREATE TABLE solicitudes (id INTEGER, ficha_id INTEGER, solicitante_id INTEGER, estado TEXT, tipo TEXT)',
            'CREATE TABLE prestamos (id INTEGER, solicitud_id INTEGER, receptor_id INTEGER, estado TEXT)',
            "INSERT INTO usuarios (id,nombre,tipo_documento,numero_documento,correo,contrasena_hash,rol_id,activo) "
            "VALUES (6,'Otro instructor','CC','6','otro@inventra.test','simulado',4,TRUE)",
            "INSERT INTO fichas VALUES (1,TRUE,'F1'), (2,TRUE,'F2')",
            'INSERT INTO instructores_fichas VALUES (4,1,TRUE), (6,1,TRUE)',
            "INSERT INTO solicitudes VALUES (1,1,4,'PENDIENTE','PRESTAMO'), (2,1,5,'PENDIENTE','PRESTAMO'), "
            "(3,1,6,'PENDIENTE','PRESTAMO'), (4,2,5,'PENDIENTE','PRESTAMO')",
            "INSERT INTO prestamos VALUES (1,1,4,'PENDIENTE'), (2,2,5,'PENDIENTE'), "
            "(3,3,6,'PENDIENTE'), (4,4,5,'PENDIENTE'), (5,NULL,4,'PENDIENTE')",
        ]:
            db.execute(text(sentencia))

    for ruta, visibles in [('/solicitudes', {1, 2}), ('/prestamos', {1, 2, 5})]:
        respuesta = cliente.get(ruta, headers=h)
        assert respuesta.status_code == 200
        assert {fila['id'] for fila in respuesta.json()} == visibles
        assert cliente.get(ruta + '/3', headers=h).status_code == 404
        assert cliente.get(ruta + '/4', headers=h).status_code == 404

    for total in (2, 1, 0):
        resultado = cliente.post('/ia/consulta', headers=h, json={
            'pregunta': '¿Cuántas solicitudes están pendientes?',
        })
        assert resultado.status_code == 200
        esperado = 'Hay 1 solicitud pendiente.' if total == 1 else f'Hay {total} solicitudes pendientes.'
        assert resultado.json() == {
            'respuesta': esperado, 'fuente': 'Consulta SQL de solicitudes', 'datos': [{'total': total}],
        }
        if total:
            with motor.begin() as db:
                db.execute(text("UPDATE solicitudes SET estado = 'ENTREGADA' WHERE id = :id"), {'id': total})
