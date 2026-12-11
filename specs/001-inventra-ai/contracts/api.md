# Contratos de API — autenticación y consulta de usuarios implementadas; resto previsto


## Códigos HTTP

| Código HTTP | Condición |
| --- | --- |
| 200 / 201 / 204 | Consulta o acción correcta / creación / cierre sin cuerpo. |
| 401 / 403 | Token ausente o inválido / usuario válido sin permiso. |
| 404 | Recurso no encontrado o no visible según política de acceso. |
| 409 | Duplicado, stock insuficiente, estado incompatible o conflicto concurrente. |
| 422 | Campos, tipos, cantidades o fechas inválidos. |
| 503 | Servicio de IA temporalmente no disponible. |

## Autenticación e inventario

| Método y ruta | Acceso | Entrada principal | Salida / SPEC |
| --- | --- | --- | --- |
| POST /auth/login | Todos (público) | correo, contrasena | 200: access_token, token_type, usuario / 06 |
| POST /auth/logout | Autenticado | Bearer | 204: revocación efectiva (backend) / 06 |
| GET /usuarios | Admin | filtros | 200: usuarios sin hash / 07 |
| POST /usuarios | Admin | nombre, documento, correo, contrasena, rol_id | 201: usuario / 07 |
| PATCH /usuarios/{id} | Admin | activo, rol_id (según permiso) | 200: usuario / 07 |
| GET /elementos | Todos | nombre, categoria_id, ubicacion_id | 200: inventario filtrado / 02 |
| POST /elementos | Admin/acopio | codigo, nombre, categoria_id, tipo, unidad_medida | 201: catálogo con creación auditada / 01 |
| PUT /elementos/{id} | Creador autorizado o administrador si falta el registro del creador | codigo, nombre, descripcion, categoria_id, stock_minimo | 200 detalle actualizado; 404 si está fuera de su alcance / 01 |
| POST /movimientos/ingresos | Admin/acopio | elemento_id, ubicacion_id, procedencia; cantidad o codigo_inventario | 201: ingreso y saldo/unidad / 01,08 |

## Solicitudes y préstamos

| Método y ruta | Acceso | Entrada principal | Salida / SPEC |
| --- | --- | --- | --- |
| GET /categorias; /ubicaciones; /fichas | Autenticado | filtros | 200: catálogo / 18,19 |
| POST /categorias; /ubicaciones; /fichas | Admin | nombre o numero_ficha, programa | 201: registro / 18,19 |
| POST /solicitudes | Instructor/aprendiz | ficha_id, ubicacion_id, tipo, finalidad, detalles[]; identidad del JWT | 201: PENDIENTE; aval según rol / 09,20,23 |
| GET /solicitudes | Autenticado | estado, tipo, fecha; alcance por ficha o propietario | 200: listado / 09,10,20 |
| PATCH /solicitudes/{id}/autorizar | Admin/autorizador | aprobar, observaciones; aval válido | 200: AUTORIZADA o RECHAZADA / 10 |
| POST /movimientos/salidas | Admin/acopio | solicitud_id | 201: consumo, solicitud ENTREGADA / 11 |
| POST /prestamos | Admin/acopio | solicitud_id, unidades[], ubicacion_destino_id, fecha_prevista | 201: préstamo PENDIENTE / 03 |
| GET /prestamos | Autenticado | estado, fechas; alcance por ficha o propietario | 200: préstamos / 03,20 |

## Devoluciones, movimientos, reportes e IA

| Método y ruta | Acceso | Entrada principal | Salida / SPEC |
| --- | --- | --- | --- |
| POST /prestamos/{id}/devoluciones | Admin/acopio | detalle_prestamo_id, ubicacion_id, estado_fisico, observaciones | 201: devolución y estado actualizado / 04,13 |
| POST /movimientos/traslados | Admin/acopio | elemento/unidad, origen, destino, cantidad, custodio, autorización verificada | 201: traslado / 12 |
| GET /elementos/{id}/historial | Roles con alcance | fecha, ubicación | 200: movimientos permitidos / 05 |
| GET /incidencias | Admin/acopio; titular según alcance | estado, unidad; titular solo sus reportes | 200: incidencias / 13 |
| GET /dashboard | Autenticado | ubicacion_id; instructor alcance ficha; aprendiz propios | 200: indicadores / 14 |
| GET /reportes/consumos | Admin/acopio/autorizador | desde, hasta, ubicacion_id, formato | 200: archivo CSV; 422 si desde es posterior a hasta / 15 |
| GET /prestamos/vencidos | Admin/acopio/autorizador | fecha, ubicación | 200: préstamos pendientes vencidos / 17 |
| POST /ia/consulta | Autenticado | pregunta | 200: respuesta y datos permitidos. Predicción semanal por material y unidad con promedio, histórico, rango observado o evidencia insuficiente / 16,21 |

## Ampliación aprendiz

| Método y ruta | Acceso | Entrada / resultado |
| --- | --- | --- |
| POST /fichas/{id}/aprendices | Admin | aprendiz_id, activo | 201 alta o cambio de estado; 409 estado repetido / SPEC-22 |
| POST /fichas/{id}/instructores | Admin | instructor_id, activo | 201 alta o cambio de estado; 409 estado repetido / SPEC-22 |
| PATCH /solicitudes/{id}/avalar | Instructor asignado | aprobar, observaciones; 200 aval / SPEC-24 |
| GET /solicitudes?ficha_id=… | Autenticado | 200 según rol; instructor ve propias y de aprendices de sus fichas activas; aprendiz solo propias / SPEC-25 |
| GET /prestamos?ficha_id=… | Autenticado | 200 según rol; instructor ve propios y de aprendices de sus fichas activas; aprendiz solo propios / SPEC-25 |
| POST /prestamos/{id}/reportes-dano | Titular | detalle_prestamo_id, descripcion; 201 incidencia pendiente / SPEC-26 |
| PATCH /incidencias/{id}/validar | Admin/acopio | confirmar, observaciones; 200 validación / SPEC-26 |
| PATCH /solicitudes/{id}/cancelar | Solicitante | 200 CANCELADA si pendiente / SPEC-27 |
| GET /mis-prestamos/alertas | Aprendiz/instructor | 200 alertas propias / SPEC-28 |

## Implementación parcial T03 (0.2.0)
- POST /auth/login: JSON correo, contrasena; devuelve access_token, token_type, expires_in (3600), usuario.
- GET /auth/me: Bearer; 200 perfil del titular sin hash (nuevo contrato auxiliar).
- POST /auth/logout: Bearer; 204; jti revocado persistentemente en auditoria.
- GET /usuarios: solo ADMINISTRADOR; offset=0, limite=100 (máx. 200); 200 lista sin hashes. POST y PATCH pendientes.

## Adenda de implementación 0.3.0
Swagger describe los endpoints actuales. `GET /roles` (admin), `GET /unidades` (admin/acopio), `GET /fichas/{id}/miembros` (admin), `GET /solicitudes/{id}` y `GET /prestamos/{id}` (alcance por rol), `GET /movimientos` (personal), `POST /movimientos/traslados/autorizar` (admin/autorizador), `GET /movimientos/traslados/autorizaciones` (admin/acopio) disponibles. La ejecución de traslado exige `autorizacion_id` y los mismos datos registrados. `PATCH /usuarios/{id}` solo admite `activo`. Reportes CSV; dashboard sin filtro de ubicación. Ver estado-implementacion.md. Los contratos originales siguen siendo objetivos de especificación.
