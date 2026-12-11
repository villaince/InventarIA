# Pruebas de aceptación — pendientes de ejecución


## Pruebas originales

| ID | Escenario | Resultado esperado |
| --- | --- | --- |
| PA-01 | Registrar nuevo portátil | Equipo guardado exitosamente |
| PA-02 | Registrar préstamo de kit de redes | Estado Prestado |
| PA-03 | Registrar devolución | Estado Disponible (si está en buen estado) |
| PA-04 | Consultar historial | Todos los movimientos visibles |
| PA-05 | Registrar elemento sin nombre | Registro rechazado |
| TP-01 | Editar un elemento propio, uno ajeno y una referencia sin creador registrado | Se registra la edición propia o administrativa de referencias sin creador. Se rechaza la edición ajena y se conserva el saldo |
| PA-06 | Generar reporte de consumos con intervalo válido e invertir sus fechas | CSV descargable con filtros válidos; HTTP 422 con intervalo invertido |

## Pruebas complementarias

| ID | Acción | Resultado esperado |
| --- | --- | --- |
| PC-01 | Filtrar inventario por nombre, categoría y ambiente. | Solo coincidencias y saldo actual. |
| PC-02 | Ingresar 10 consumibles; entregar 4 autorizados; intentar retirar 7. | Saldo 6; segundo retiro rechazado; historial consistente. |
| PC-03 | Intentar prestar dos veces una misma unidad; fecha anterior. | Rechazo; un solo préstamo abierto. |
| PC-04 | Devolver dañado con observación; repetir devolución; simular pérdida. | Incidencia; no disponible; duplicado rechazado. |
| PC-05 | Trasladar recurso autorizado y consultar historial. | Origen/destino/custodio registrados y saldos consistentes. |
| PC-06 | Comparar dashboard con conteos SQL de datos de prueba. | Indicadores iguales; unidades no mezcladas. |
| PC-07 | Login válido, inválido, inactivo y acceso de instructor a administración. | Token válido; 401/403 según caso. |
| PC-08 | Consultar saldo, stock bajo, equipos dañados y conteo de solicitudes pendientes, con y sin coincidencias; pedir modificación y datos ajenos. | Las consultas muestran coincidencias autorizadas o indican que no hay ninguna. El conteo devuelve cero si corresponde. Escrituras y datos ajenos denegados. |
| PC-09 | Crear categoría, ubicación y ficha; repetir nombres/número. | Registros consultables; duplicados rechazados. |
| PC-10 | Solicitar, autorizar y entregar; intentar entrega sin autorización. | Estados correctos; entrega no autorizada rechazada. |
| PC-11 | Consultar préstamo vencido y cerrado. | Solo pendiente con fecha pasada figura vencido. |
| PC-12 | Solicitar predicción con cuatro semanas registradas, con historial insuficiente y desde una ficha ajena. | Promedio, semanas, unidad y rango observados; aviso si faltan datos autorizados. |
| PC-13 | Asignar aprendiz e instructor; repetir la misma asignación, desactivar, reactivar e intentar rol incorrecto o ficha inactiva. | Cambios de estado permitidos; 409 al repetir el mismo estado; altas inválidas rechazadas. |
| PC-14 | Aprendiz solicita recurso de su ficha y luego de ficha ajena. | Primera pendiente de aval; segunda rechazada; stock intacto. |
| PC-15 | Instructor asignado avala; instructor ajeno intenta avalar. | Solo asignado puede emitir aval; auditoría registrada. |
| PC-16 | Autorizar sin aval, con aval aprobado, y entregar. Probar rechazo de aval. | Sin aval no autoriza; aval correcto habilita autorización; rechazo no permite entrega. |
| PC-17 | Consultar listas y detalles de solicitudes y préstamos propios, de aprendices de la ficha, de otro instructor de esa ficha y de otra ficha. | Instructor ve propios y de aprendices de su ficha. Aprendiz solo propios. Los detalles ajenos devuelven 404. |
| PC-18 | Titular reporta daño y acopio valida; tercero intenta reportar. | Reporte no altera inventario; validación registrada; tercero denegado. |
| PC-19 | Cancelar propia pendiente e intentar cancelar autorizada o ajena. | Solo pendiente propia cancelada; auditoría sin alterar saldo. |
| PC-20 | Consultar alertas personales con préstamos propios, ajenos y cerrados. | Solo propios pendientes próximos a vencer o vencidos. |

## Trazabilidad

| Requisito | Historia(s) | Pruebas asociadas |
| --- | --- | --- |
| RF-01 | HU-01 | PA-01, PA-05 |
| RF-02 | HU-02 | PC-01: filtros y disponibilidad |
| RF-03 | HU-08, HU-09, HU-10, HU-11 | PC-02: ingreso y consumo; saldo insuficiente |
| RF-04 | HU-03, HU-20 | PA-02; PC-03: préstamo duplicado |
| RF-05 | HU-04, HU-13 | PA-03; PC-04: devolución dañada o duplicada |
| RF-06 | HU-05, HU-12 | PA-04; PC-05: traslado y trazabilidad |
| RF-07 | HU-14 | PC-06: indicadores correctos |
| RF-18 | HU-15 | PA-06 |
| RF-10, RF-11 | HU-06, HU-07 | PC-07: autenticación y acceso denegado |
| RF-19 | HU-16 | PC-08: consulta IA autorizada |

| RF | SPEC / tarea | Verificación |
| --- | --- | --- |
| RF-08 | SPEC-17 / T10 | PC-11 (opcional) |
| RF-09 | SPEC-21 / T10 | PC-12 |
| RF-12,13,21 | SPEC-18,19 / T04 | PC-09 |
| RF-14,15 | SPEC-09,10,11 / T05 | PC-02, PC-10 |
| RF-16 | SPEC-12 / T07 | PC-05 |
| RF-17 | SPEC-13 / T06 | PC-04 |
| RF-20 | SPEC-05,08,11,12 / T04–T07 | PA-04, PC-02, PC-05 |
| RF-22 | SPEC-22 / T04,T12 | PC-13 |
| RF-23 | SPEC-23 / T05,T12 | PC-14 |
| RF-24 | SPEC-24 / T05,T12 | PC-15,16 |
| RF-25 | SPEC-25 / T06,T12 | PC-17 |
| RF-26 | SPEC-26 / T06,T12 | PC-18 |
| RF-27 | SPEC-27 / T05,T12 | PC-19 |
| RF-28 | SPEC-28 / T10,T12 | PC-20 (opcional) |

Los scripts SQL están en `database/`. Las pruebas HTTP y UI se implementarán por módulo. El resultado esperado no equivale a un resultado obtenido.
