# Especificación funcional — Inventra AI

Fuente: documento SDD v3.0, Caso 1. Estado: propuesta para revisión del equipo.

### 1.2. Planteamiento del problema

El Centro de Acopio y los ambientes de formación presentan dificultades para administrar los materiales, herramientas, kits y equipos utilizados durante los procesos de formación.

La falta de un sistema centralizado dificulta conocer:

La cantidad de recursos disponibles.

La ubicación actual de los elementos.

Las personas responsables de los préstamos.

Las fechas previstas de devolución.

El estado físico de los equipos.

Los consumos de materiales por ficha de formación.

El historial de movimientos.

Las pérdidas y daños de los recursos.

Estas dificultades afectan el control de los recursos institucionales y la toma de decisiones. 

### 1.3. Justificación

El desarrollo de Inventra AI permitirá centralizar y automatizar la gestión de los recursos de formación, mejorando el control de existencias, préstamos, devoluciones y movimientos entre ambientes.

La incorporación de inteligencia artificial facilitará la consulta y el análisis de la información, permitiendo identificar necesidades de abastecimiento, préstamos vencidos y tendencias de consumo.

### 1.4. Objetivo general

Desarrollar un sistema web inteligente para la gestión de inventarios, préstamos y trazabilidad de los recursos de formación del SENA, que permita controlar su disponibilidad, ubicación, estado y movimientos mediante una plataforma centralizada.

### 1.5. Objetivos específicos

Implementar un sistema de autenticación y autorización basado en roles.

Administrar el registro de materiales, herramientas, kits y equipos.

Controlar las existencias en los diferentes ambientes de formación.

Gestionar ingresos, salidas, consumos y traslados.

Automatizar los procesos de préstamos y devoluciones.

Mantener la trazabilidad histórica de los recursos.

Generar reportes e indicadores estadísticos.

Integrar inteligencia artificial para consultar y analizar información del inventario.

## Alcance

| Dentro del alcance | Fuera del alcance inicial |
| --- | --- |
| Autenticación y roles | Aplicación móvil nativa |
| Gestión de usuarios | Integración con sistemas contables |
| Gestión de inventario | Compra automática de materiales |
| Gestión de ubicaciones | Integración con plataformas externas del SENA |
| Ingresos y salidas | Reconocimiento facial |
| Préstamos y devoluciones | Dispositivos IoT |
| Traslados entre ambientes | Seguimiento mediante GPS |
| Trazabilidad e incidencias | Integración RFID |
| Dashboard y reportes |  |
| Asistente de inteligencia artificial |  |
| Portal del aprendiz y aval académico por ficha |  |

## Roles y permisos

| Funcionalidad | Admin. | Acopio | Autorizador | Instructor | Aprendiz |
| --- | --- | --- | --- | --- | --- |
| Iniciar sesión | Sí | Sí | Sí | Sí | Sí |
| Gestionar usuarios | Sí | No | No | No | No |
| Gestionar categorías | Sí | No | No | No | No |
| Gestionar ubicaciones | Sí | No | No | No | No |
| Registrar elementos | Sí | Sí | No | No | No |
| Consultar inventario | Sí | Sí | Sí | Sí | Sí |
| Registrar ingresos | Sí | Sí | No | No | No |
| Solicitar materiales | No | No | No | Sí | Sí |
| Solicitar préstamos | No | No | No | Sí | Sí |
| Autorizar solicitudes | Sí | No | Sí | No | No |
| Entregar materiales | Sí | Sí | No | No | No |
| Registrar préstamos | Sí | Sí | No | No | No |
| Registrar devoluciones | Sí | Sí | No | No | No |
| Registrar incidencias | Sí | Sí | No | No | No |
| Realizar traslados | Sí | Sí | No | No | No |
| Consultar historial general | Sí | Sí | Sí | No | No |
| Consultar historial propio | Sí | Sí | Sí | Sí | Sí |
| Generar reportes | Sí | Sí | Sí | No | No |
| Consultar IA según permisos | Sí | Sí | Sí | Sí | Sí |
| Gestionar fichas y asignaciones | Sí | No | No | No | No |
| Avalar solicitudes de aprendices | No | No | No | Sí* | No |
| Consultar solicitudes y préstamos de su ficha | Sí | Sí | Sí | Sí* | No |
| Reportar daños en recursos propios | Sí | Sí | No | Sí | Sí |
| Cancelar solicitud pendiente propia | No | No | No | Sí | Sí |

| Aspecto | Instructor | Aprendiz |
| --- | --- | --- |
| Responsabilidad | Supervisión académica y uso de recursos. | Uso directo de recursos para formación. |
| Solicitud propia | Pasa directamente a autorización institucional. | Requiere aval previo del instructor de su ficha. |
| Aval académico | Aprueba o rechaza solicitudes de aprendices de sus fichas. | No puede avalar ni autorizar. |
| Visibilidad | Propia y de aprendices de fichas asignadas. | Solo propia; no consulta datos ajenos. |
| Custodia y devolución | Responsable de lo que recibe; reporta daños. | Responsable de lo que recibe; reporta daños. |
| Operación de almacén | No cambia existencias ni confirma devoluciones. | Tampoco cambia existencias ni confirma devoluciones. |
| IA | Consultas propias y de fichas asignadas; datos mínimos. | Consultas propias y disponibilidad. |

## Requerimientos funcionales

| ID | Requerimiento funcional | Prioridad |
| --- | --- | --- |
| RF-01 | Registrar elementos de inventario | Must Have |
| RF-02 | Consultar y filtrar inventario | Must Have |
| RF-03 | Registrar ingresos y salidas | Must Have |
| RF-04 | Gestionar préstamos | Must Have |
| RF-05 | Registrar devoluciones | Must Have |
| RF-06 | Consultar trazabilidad histórica | Should Have |
| RF-07 | Visualizar dashboard de indicadores | Should Have |
| RF-08 | Generar alertas de devolución | Could Have |
| RF-09 | Predecir consumos mediante IA | Could Have |

| ID | Requerimiento funcional | Prioridad propuesta |
| --- | --- | --- |
| RF-10 | Autenticar usuarios | Must Have |
| RF-11 | Administrar usuarios y roles | Must Have |
| RF-12 | Gestionar categorías | Must Have |
| RF-13 | Gestionar ubicaciones | Must Have |
| RF-14 | Solicitar materiales de consumo | Must Have |
| RF-15 | Autorizar solicitudes | Must Have |
| RF-16 | Registrar traslados | Should Have |
| RF-17 | Registrar daños y pérdidas | Must Have |
| RF-18 | Generar reportes descargables | Must Have |
| RF-19 | Consultar asistente de IA | Must Have |
| RF-20 | Registrar auditoría de operaciones | Must Have |
| RF-21 | Gestionar fichas de formación | Must Have |

| ID | Requerimiento funcional | Prioridad |
| --- | --- | --- |
| RF-22 | Asignar aprendices e instructores a fichas activas | Must Have |
| RF-23 | Permitir solicitudes de aprendices con aval previo | Must Have |
| RF-24 | Avalar solicitudes de aprendices de fichas asignadas | Must Have |
| RF-25 | Consultar solicitudes, préstamos e historial propio; supervisión por ficha | Must Have |
| RF-26 | Reportar daños de recursos propios sin modificar inventario | Should Have |
| RF-27 | Cancelar solicitudes pendientes propias | Should Have |
| RF-28 | Consultar alertas personales de devolución | Could Have |

## Requerimientos no funcionales

| ID | Categoría | Requerimiento |
| --- | --- | --- |
| RNF-01 | Seguridad | Las contraseñas deben almacenarse mediante hash seguro. |
| RNF-02 | Seguridad | Las rutas privadas deben protegerse mediante JWT. |
| RNF-03 | Autorización | Cada usuario solo podrá realizar las acciones permitidas por su rol. |
| RNF-04 | Rendimiento | Las consultas normales deberían responder en menos de 3 segundos. |
| RNF-05 | Usabilidad | La interfaz debe ser intuitiva y adaptable a diferentes pantallas. |
| RNF-06 | Integridad | Las operaciones de inventario deben utilizar transacciones. |
| RNF-07 | Mantenibilidad | El código debe organizarse en capas y módulos independientes. |
| RNF-08 | Compatibilidad | El sistema debe funcionar en navegadores modernos. |
| RNF-09 | Trazabilidad | Los movimientos deben conservar su historial. |
| RNF-10 | Escalabilidad | Debe permitir agregar nuevas ubicaciones y categorías. |
| RNF-11 | Documentación | La API debe estar documentada mediante Swagger. |
| RNF-12 | Seguridad de IA | La inteligencia artificial no debe modificar directamente el inventario. |

## Reglas de negocio

| ID | Regla |
| --- | --- |
| RN-01 | Todo elemento debe poseer un identificador único. |
| RN-02 | No se pueden prestar elementos prestados, dañados o dados de baja. |
| RN-03 | Toda salida debe estar autorizada por un responsable. |
| RN-04 | Toda devolución debe registrar el estado físico del elemento. |
| RN-05 | Todo movimiento debe registrar usuario, fecha, hora y acción. |
| RN-06 | El inventario nunca podrá tener cantidades negativas. |

| ID | Regla |
| --- | --- |
| RN-07 | La fecha prevista de devolución no puede ser anterior a la fecha del préstamo. |
| RN-08 | Una devolución solo puede asociarse a un préstamo pendiente. |
| RN-09 | Un elemento dañado o perdido no debe regresar automáticamente al inventario disponible. |
| RN-10 | Los materiales consumibles no requieren devolución. |
| RN-11 | Un traslado debe tener ubicaciones de origen y destino diferentes. |
| RN-12 | No se puede retirar una cantidad superior a las existencias disponibles. |
| RN-13 | Una solicitud debe estar autorizada antes de confirmar la entrega. |
| RN-14 | Los movimientos históricos no deben eliminarse físicamente. |
| RN-15 | Un usuario inactivo no podrá iniciar sesión. |
| RN-16 | Los instructores consultan sus registros y los de aprendices de sus fichas asignadas, con datos mínimos necesarios. |
| RN-17 | Una misma unidad de un préstamo no puede devolverse o resolverse dos veces. |
| RN-18 | La modificación de existencias y el registro del movimiento deben ejecutarse en una misma transacción. |

| ID | Regla |
| --- | --- |
| RN-19 | Todo aprendiz debe estar asociado a una ficha activa para solicitar recursos. |
| RN-20 | Las solicitudes de aprendices requieren aval de instructor asignado a su ficha. |
| RN-21 | El instructor solo puede avalar solicitudes pendientes de aprendices de fichas activas asignadas. |
| RN-22 | No se autoriza ni entrega una solicitud de aprendiz sin aval aprobado. |
| RN-23 | El aprendiz solo consulta sus solicitudes, préstamos e incidencias personales. |
| RN-24 | El aprendiz no avala ni autoriza solicitudes; el instructor tampoco autoriza salidas. |
| RN-25 | Solo administrador o acopio confirman entrega y devolución. |
| RN-26 | El reporte de daño no modifica automáticamente existencias ni estado físico; acopio verifica. |
| RN-27 | Solicitante puede cancelar su solicitud solo mientras PENDIENTE, antes de la autorización final. |
| RN-28 | Aval, autorización, rechazo, cancelación y entrega conservan actor, fecha y resultado auditado. |

## Historias de usuario

| ID | Como | Quiero | Para | Puntos propuestos |
| --- | --- | --- | --- | --- |
| HU-01 | Administrador | Registrar elementos | Actualizar el inventario | 3 |
| HU-02 | Encargado | Consultar inventario | Conocer la disponibilidad | 3 |
| HU-03 | Encargado | Registrar préstamos | Controlar los recursos entregados | 5 |
| HU-04 | Encargado | Registrar devoluciones | Actualizar la disponibilidad | 5 |
| HU-05 | Administrador | Consultar trazabilidad | Conocer el historial | 3 |
| HU-06 | Usuario | Iniciar sesión | Acceder al sistema | 3 |
| HU-07 | Administrador | Gestionar usuarios | Controlar accesos | 3 |
| HU-08 | Encargado | Registrar ingresos | Actualizar existencias | 3 |
| HU-09 | Instructor | Solicitar materiales | Realizar actividades de formación | 5 |
| HU-10 | Autorizador | Autorizar solicitudes | Controlar salidas | 3 |
| HU-11 | Encargado | Registrar consumos | Descontar materiales entregados | 3 |
| HU-12 | Encargado | Trasladar elementos | Controlar ubicaciones | 5 |
| HU-13 | Encargado | Registrar incidencias | Controlar daños y pérdidas | 3 |
| HU-14 | Administrador | Visualizar dashboard | Analizar indicadores | 3 |
| HU-15 | Administrador | Descargar reportes | Auditar inventarios | 3 |
| HU-16 | Usuario | Consultar la IA | Obtener información relevante | 5 |
| HU-17 | Administrador | Consultar alertas | Identificar préstamos vencidos | 2 |
| HU-18 | Administrador | Gestionar categorías y ubicaciones | Organizar recursos | 3 |
| HU-19 | Administrador | Gestionar fichas | Identificar los grupos de formación | 2 |
| HU-20 | Instructor | Solicitar préstamos | Utilizar equipos y herramientas | 3 |
| HU-21 | Aprendiz | Consultar recursos disponibles | Planificar mis actividades | 2 |
| HU-22 | Aprendiz | Solicitar préstamos | Utilizar equipos de formación | 3 |
| HU-23 | Aprendiz | Solicitar consumibles | Realizar mis prácticas | 3 |
| HU-24 | Instructor | Avalar solicitudes de aprendices | Supervisar el uso de recursos | 3 |
| HU-25 | Aprendiz | Consultar mis préstamos y solicitudes | Cumplir mis responsabilidades | 2 |
| HU-26 | Aprendiz | Reportar daños | Informar novedades | 3 |
| HU-27 | Aprendiz | Consultar alertas personales | Evitar retrasos | 2 |
| HU-28 | Administrador | Asignar usuarios a fichas | Organizar grupos | 3 |
| HU-29 | Solicitante | Cancelar solicitud pendiente | Evitar solicitudes innecesarias | 2 |

## Escenarios verificables

### SPEC-01 · Registrar elementos

Trazabilidad: HU-01 | RF-01; RN-01,06 | Pruebas: PA-01, PA-05.

Actores y precondiciones: Administrador / acopio; catálogo, unidad o saldo inicial.

Escenario principal: Dado un código nuevo y campos válidos, cuando registra el recurso, entonces aparece en inventario.

Escenario alternativo: Código duplicado o nombre vacío: rechazar sin crear registro.

El administrador o encargado de acopio puede editar el código, nombre, descripción, categoría y stock mínimo de un elemento que haya creado. El administrador también puede editar referencias cargadas por SQL o anteriores al registro de creadores. La auditoría registra las altas y las ediciones. TP-01 verifica los permisos y la conservación del saldo.

### SPEC-02 · Consultar inventario

Trazabilidad: HU-02 | RF-02; RN-06 | Pruebas: PC-01.

Actores y precondiciones: Todos; inventario autorizado.

Escenario principal: Dado inventario existente, cuando filtra por nombre, ubicación y categoría, entonces recibe coincidencias y disponibilidad actual.

Escenario alternativo: Sin coincidencias: lista vacía; no exponer custodia restringida.

### SPEC-03 · Registrar préstamos

Trazabilidad: HU-03 | RF-04; RN-02,03,07,18 | Pruebas: PA-02, PC-03.

Actores y precondiciones: Administrador / acopio; unidad disponible, autorización y aval aprobado cuando el receptor es aprendiz.

Escenario principal: Dado un préstamo autorizado, cuando entrega unidades válidas, entonces registra responsables, fechas, custodia y estado PRESTADO.

Escenario alternativo: Unidad no disponible, duplicada o fecha inválida: no prestar ni alterar saldo.

### SPEC-04 · Registrar devoluciones

Trazabilidad: HU-04 | RF-05; RN-04,08,09,17,18 | Pruebas: PA-03, PC-04.

Actores y precondiciones: Administrador / acopio; préstamo pendiente.

Escenario principal: Dada una unidad pendiente, cuando retorna en buen estado, entonces queda DISPONIBLE y se cierra el préstamo si todas están resueltas.

Escenario alternativo: Daño/pérdida: incidencia y no disponibilidad; devolución repetida: rechazar.

### Anexo C (continuación)

### SPEC-05 · Consultar trazabilidad

Trazabilidad: HU-05 | RF-06,20; RN-05,14 | Pruebas: PA-04, PC-05.

Actores y precondiciones: Admin. / acopio / autorizador; instructor registros propios y de fichas asignadas; aprendiz solo propios.

Escenario principal: Dado un elemento con movimientos, cuando consulta su historial, entonces observa tipo, cantidad, fecha, ubicación y responsable permitidos.

Escenario alternativo: Consulta fuera de propiedad o ficha asignada: denegar.

### SPEC-06 · Iniciar sesión

Trazabilidad: HU-06 | RF-10; RN-15 | Pruebas: PC-07.

Actores y precondiciones: Todos; usuario activo.

Escenario principal: Dadas credenciales válidas, cuando inicia sesión, entonces recibe token y perfil autorizado.

Escenario alternativo: Credenciales erróneas, usuario inactivo o token inválido: negar acceso.

### SPEC-07 · Gestionar usuarios

Trazabilidad: HU-07 | RF-11; RN-15,16 | Pruebas: PC-07.

Actores y precondiciones: Administrador; sesión válida.

Escenario principal: Dado un administrador, cuando crea o desactiva usuarios, entonces se actualiza su acceso sin borrar historial.

Escenario alternativo: Correo/documento duplicado o actor no autorizado: rechazar.

### SPEC-08 · Registrar ingresos

Trazabilidad: HU-08 | RF-03; RN-05,06,18 | Pruebas: PC-02.

Actores y precondiciones: Administrador / acopio; elemento y ubicación activos.

Escenario principal: Dado un ingreso válido, cuando confirma procedencia y cantidad/unidad, entonces incrementa saldo o crea unidad y movimiento.

Escenario alternativo: Cantidad no positiva o código repetido: revertir operación.

### Anexo C (continuación)

### SPEC-09 · Solicitar materiales

Trazabilidad: HU-09 | RF-14; RN-10,12,13 | Pruebas: PC-02, PC-10.

Actores y precondiciones: Instructor o aprendiz; ficha, finalidad, ubicación. Aprendiz con membresía activa.

Escenario principal: Dado saldo suficiente, cuando solicita consumibles, entonces registra PENDIENTE sin descontar existencias; aprendiz espera aval, instructor no lo requiere.

Escenario alternativo: Cantidad superior a saldo o ficha inválida: rechazar.

### SPEC-10 · Autorizar solicitudes

Trazabilidad: HU-10 | RF-15; RN-03,13 | Pruebas: PC-10.

Actores y precondiciones: Administrador / autorizador; solicitud pendiente con aval APROBADO o NO_REQUERIDO.

Escenario principal: Dada una solicitud pendiente, cuando se aprueba o rechaza, entonces registra decisión, autorizador y fecha.

Escenario alternativo: Aval pendiente/rechazado, solicitud respondida o actor sin permiso: rechazar sin entregar.

### SPEC-11 · Registrar consumos

Trazabilidad: HU-11 | RF-03,14; RN-06,10,12,13,18 | Pruebas: PC-02, PC-10.

Actores y precondiciones: Administrador / acopio; consumo autorizado.

Escenario principal: Dada una solicitud autorizada y saldo suficiente, cuando confirma entrega, entonces descuenta y registra consumo y estado ENTREGADA.

Escenario alternativo: Sin autorización, saldo insuficiente o entrega duplicada: revertir.

### SPEC-12 · Trasladar elementos

Trazabilidad: HU-12 | RF-16; RN-03,05,11,18 | Pruebas: PC-05.

Actores y precondiciones: Administrador / acopio; origen, destino, autorización y custodio.

Escenario principal: Dado un traslado válido, cuando se confirma, entonces se actualizan ubicación o saldos y se registra movimiento.

Escenario alternativo: Origen igual al destino, stock insuficiente o equipo no disponible: rechazar.

### Anexo C (continuación)

### SPEC-13 · Registrar incidencias

Trazabilidad: HU-13 | RF-17; RN-04,09 | Pruebas: PC-04.

Actores y precondiciones: Administrador / acopio; unidad prestada con novedad.

Escenario principal: Dado un daño o pérdida, cuando se resuelve devolución con observación, entonces crea incidencia y conserva estado no disponible.

Escenario alternativo: Observación ausente: rechazar.

### SPEC-14 · Visualizar dashboard

Trazabilidad: HU-14 | RF-07; RN-06 | Pruebas: PC-06.

Actores y precondiciones: Administrador / acopio / autorizador; instructor vista propia y fichas asignadas; aprendiz vista propia.

Escenario principal: Dados registros de prueba, cuando consulta el dashboard, entonces los conteos coinciden con los estados y filtros aplicables.

Escenario alternativo: Sin datos: indicadores en cero; no sumar unidades con metros.

### SPEC-15 · Descargar reportes

Trazabilidad: HU-15 | RF-18; RN-05 | Pruebas: PA-06.

Actores y precondiciones: Administrador / acopio / autorizador.

Escenario principal: Dado un período válido, cuando descarga consumos, entonces obtiene archivo tabular con los registros filtrados.

Escenario alternativo: Rango inválido o permiso insuficiente: rechazar.

### SPEC-16 · Consultar la IA

Trazabilidad: HU-16 | RF-19; RN-16,23; RNF-12 | Pruebas: PC-08, PC-17.

Actores y precondiciones: Todos; IA con herramientas de solo lectura.

Escenario principal: Dada una pregunta de inventario permitida, cuando se consulta IA, entonces responde con resultados reales autorizados.

Para stock bajo, el asistente suma las existencias disponibles de cada consumible activo en todas sus ubicaciones y las compara con su mínimo configurado. Si ninguno está en el mínimo o por debajo, lo indica explícitamente.

Para equipos dañados, el asistente muestra las referencias retornables activas con unidades registradas como dañadas, agrupadas por ubicación. Si no hay coincidencias, lo indica explícitamente.

Para el conteo de solicitudes pendientes, el asistente calcula el total de solicitudes visibles para el rol en estado PENDIENTE, incluido cero.

Escenario alternativo: Solicitud de escritura o datos ajenos: negar; si falla proveedor, informar sin inventar.

### Anexo C (continuación)

### SPEC-17 · Consultar alertas

Trazabilidad: HU-17 | RF-08; RN-07 | Pruebas: PC-11.

Actores y precondiciones: Administrador; préstamos pendientes.

Escenario principal: Dado un préstamo pendiente con fecha pasada, cuando consulta alertas, entonces aparece vencido.

Escenario alternativo: Préstamo cerrado o no vencido: no aparece como alerta.

### SPEC-18 · Gestionar categorías y ubicaciones

Trazabilidad: HU-18 | RF-12,13 | Pruebas: PC-09.

Actores y precondiciones: Administrador; categorías y ubicaciones.

Escenario principal: Dado un nombre nuevo, cuando registra categoría o ubicación, entonces queda disponible para el inventario.

Escenario alternativo: Duplicado o actor sin permiso: rechazar; preservar referencias históricas.

### SPEC-19 · Gestionar fichas

Trazabilidad: HU-19 | RF-21 | Pruebas: PC-09.

Actores y precondiciones: Administrador; número de ficha y programa.

Escenario principal: Dada una ficha válida, cuando la registra, entonces se puede asociar a solicitudes.

Escenario alternativo: Número duplicado o campo obligatorio ausente: rechazar.

### SPEC-20 · Solicitar préstamos

Trazabilidad: HU-20 | RF-04; RN-02,03,13 | Pruebas: PC-10.

Actores y precondiciones: Instructor o aprendiz con ficha activa; solicitud de equipos retornables.

Escenario principal: Dado equipo disponible, cuando solicita unidades enteras, entonces queda PENDIENTE hasta aval (si corresponde), autorización y entrega.

Escenario alternativo: Cantidad fraccionaria o superior a disponibilidad: rechazar.

### SPEC-21 · Predicción de consumo (opcional)

RF-09. Dado historial suficiente y comparable por material y unidad de medida, cuando se solicita una estimación, entonces se presenta el período, método, datos de referencia e incertidumbre. Si no existe historial suficiente, informar la limitación. Prueba PC-12; no forma parte del MVP obligatorio.

El asistente estima los próximos siete días con el promedio de las cuatro semanas completas anteriores a la fecha de consulta en Colombia. Exige consumos registrados en las cuatro semanas y usa el menor y mayor total semanal como rango descriptivo. Aplica los permisos de consulta antes de agregar cantidades.

### Anexo C (continuación) — ampliación aprendiz

### SPEC-22 · Asignar usuarios a fichas

Trazabilidad: HU-28 | RF-22 | RN-19,21 | PC-13.

Actores y precondiciones: Administrador; usuarios activos de rol correspondiente.

Escenario principal: Dada ficha activa, cuando asigna aprendiz o instructor, entonces se conserva membresía o asignación única.

Escenario alternativo: Rol incorrecto, ficha inactiva al activar o asignación repetida con el mismo estado: rechazar. Se permite desactivar una asignación existente y reactivarla cuando la ficha está activa.

### SPEC-23 · Solicitar recursos como aprendiz

Trazabilidad: HU-21,22,23 | RF-23 | RN-19,20 | PC-14.

Actores y precondiciones: Aprendiz autenticado y miembro de ficha activa.

Escenario principal: Dado saldo suficiente, cuando solicita recurso, entonces solicitud PENDIENTE y aval PENDIENTE, sin reservar saldo.

Escenario alternativo: Ficha ajena, cantidad inválida o saldo insuficiente: rechazar.

### SPEC-24 · Avalar solicitudes

Trazabilidad: HU-24 | RF-24 | RN-20–22,28 | PC-15,16.

Actores y precondiciones: Instructor asignado a ficha activa; solicitud PENDIENTE.

Escenario principal: Dada solicitud de aprendiz, cuando avala, entonces registra actor, fecha y APROBADO; pasa a autorización. Si rechaza, motivo y solicitud RECHAZADA.

Escenario alternativo: Instructor de otra ficha, aval repetido o autorización sin aval: denegar.

### Anexo C (continuación) — ampliación aprendiz

### SPEC-25 · Consultar registros personales y por ficha

Trazabilidad: HU-25 | RF-25 | RN-16,23 | PC-17.

Actores y precondiciones: Instructor o aprendiz autenticado.

Escenario principal: Dado usuario válido, cuando consulta solicitudes y préstamos, entonces aprendiz ve solo propios e instructor ve propios y aprendices de sus fichas.

Escenario alternativo: ID ajeno o ficha no asignada: denegar sin exponer datos.

### SPEC-26 · Reportar daños

Trazabilidad: HU-26 | RF-26 | RN-25,26 | PC-18.

Actores y precondiciones: Instructor o aprendiz titular del préstamo; administrador/acopio valida.

Escenario principal: Dado equipo bajo custodia, cuando reporta daño, entonces registra incidencia PENDIENTE sin cambiar stock; acopio confirma o descarta.

Escenario alternativo: Préstamo ajeno o reporte vacío: rechazar.

### SPEC-27 · Cancelar solicitud pendiente

Trazabilidad: HU-29 | RF-27 | RN-27,28 | PC-19.

Actores y precondiciones: Solicitante autenticado; solicitud PENDIENTE.

Escenario principal: Cuando cancela una solicitud propia pendiente, entonces estado CANCELADA y auditoría, sin cambiar saldo.

Escenario alternativo: Autorizada, entregada, ajena o ya cerrada: rechazar.

### SPEC-28 · Consultar alertas personales

Trazabilidad: HU-27 | RF-28 | RN-23 | PC-20.

Actores y precondiciones: Aprendiz autenticado con préstamos.

Escenario principal: Cuando consulta alertas, entonces aparecen sus préstamos pendientes próximos a vencer o vencidos.

Escenario alternativo: No mostrar préstamos ajenos o cerrados. Opcional.

## Precisión técnica de SPEC-06 (T03)
- JWT HS256 con duración de 60 minutos, sub, jti, rol, emisor y audiencia. El servidor verifica el usuario activo y rol actual en cada solicitud.
- GET /auth/me devuelve solo el perfil propio. Logout registra jti en auditoria (sin almacenar el JWT). El token revocado devuelve 401.
- No se requiere tabla nueva. Las contraseñas existentes se verifican mediante pgcrypto.
