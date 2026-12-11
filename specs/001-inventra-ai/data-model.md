# Modelo de datos

El SQL en `database/inventra_ai_5_roles.sql` es la referencia física actual. Las siguientes tablas describen el diseño; verificar diferencias con el SQL antes de implementar.


## Entidades

| N.º | Tabla | Responsabilidad |
| --- | --- | --- |
| 1 | roles | Roles disponibles |
| 2 | usuarios | Información y credenciales de usuarios |
| 3 | categorias | Clasificación de recursos |
| 4 | ubicaciones | Ambientes y almacenes |
| 5 | elementos | Catálogo general de recursos |
| 6 | unidades_elemento | Identificación individual de equipos retornables |
| 7 | existencias | Cantidades de consumibles por ubicación |
| 8 | fichas | Fichas de formación |
| 9 | solicitudes | Solicitudes de materiales o préstamos |
| 10 | detalle_solicitudes | Recursos solicitados |
| 11 | prestamos | Información de cada préstamo |
| 12 | detalle_prestamos | Unidades físicas prestadas |
| 13 | devoluciones | Devolución de cada unidad prestada |
| 14 | movimientos | Ingresos, consumos, préstamos y traslados |
| 15 | incidencias | Daños y pérdidas |
| 16 | auditoria | Registro de acciones del sistema |
| 17 | aprendices_fichas | Membresías de aprendices en fichas |
| 18 | instructores_fichas | Asignaciones de instructores a fichas |

## Diccionario usuarios

| Campo | Tipo | Restricción |
| --- | --- | --- |
| id | BIGINT | PK |
| nombre | VARCHAR(150) | NOT NULL |
| tipo_documento | VARCHAR(20) | NOT NULL |
| numero_documento | VARCHAR(30) | UNIQUE |
| correo | VARCHAR(150) | UNIQUE |
| contrasena_hash | VARCHAR(255) | NOT NULL |
| rol_id | BIGINT | FK |
| activo | BOOLEAN | DEFAULT TRUE |
| fecha_creacion | TIMESTAMPTZ | NOT NULL |

## Diccionario elementos

| Campo | Tipo | Restricción |
| --- | --- | --- |
| id | BIGINT | PK |
| codigo | VARCHAR(50) | UNIQUE |
| nombre | VARCHAR(150) | NOT NULL |
| descripcion | TEXT | Opcional |
| categoria_id | BIGINT | FK |
| tipo | ENUM | CONSUMIBLE / RETORNABLE |
| unidad_medida | VARCHAR(30) | NOT NULL |
| stock_minimo | NUMERIC(12,2) | Mayor o igual a 0 |
| activo | BOOLEAN | DEFAULT TRUE |

## Diccionario unidades_elemento

| Campo | Tipo | Restricción |
| --- | --- | --- |
| id | BIGINT | PK |
| elemento_id | BIGINT | FK |
| codigo_inventario | VARCHAR(50) | UNIQUE |
| numero_serial | VARCHAR(100) | Opcional |
| ubicacion_id | BIGINT | FK, almacén o ambiente asignado |
| custodio_id | BIGINT | FK, opcional |
| estado | ENUM | NOT NULL |
| fecha_registro | TIMESTAMPTZ | NOT NULL |

## Diccionario existencias

| Campo | Tipo | Restricción |
| --- | --- | --- |
| id | BIGINT | PK |
| elemento_id | BIGINT | FK |
| ubicacion_id | BIGINT | FK |
| cantidad | NUMERIC(12,2) | CHECK cantidad >= 0 |
| fecha_actualizacion | TIMESTAMPTZ | NOT NULL |

## Diccionario prestamos

| Campo | Tipo | Restricción |
| --- | --- | --- |
| id | BIGINT | PK |
| solicitud_id | BIGINT | FK |
| receptor_id | BIGINT | FK usuarios |
| entregador_id | BIGINT | FK usuarios |
| autorizador_id | BIGINT | FK usuarios |
| fecha_prestamo | TIMESTAMPTZ | NOT NULL |
| fecha_prevista_devolucion | TIMESTAMPTZ | NOT NULL |
| estado | ENUM | PENDIENTE / CERRADO |
| observaciones | TEXT | Opcional |

## Diccionario detalle_prestamos

| Campo | Tipo | Restricción |
| --- | --- | --- |
| id | BIGINT | PK |
| prestamo_id | BIGINT | FK |
| unidad_elemento_id | BIGINT | FK |
| estado_entrega | VARCHAR(50) | NOT NULL |

## Diccionario devoluciones

| Campo | Tipo | Restricción |
| --- | --- | --- |
| id | BIGINT | PK |
| detalle_prestamo_id | BIGINT | FK, UNIQUE |
| recibido_por_id | BIGINT | FK usuarios |
| fecha_devolucion | TIMESTAMPTZ | NOT NULL |
| estado_fisico | ENUM | NOT NULL |
| observaciones | TEXT | Opcional |

## Diccionario movimientos

| Campo | Tipo | Restricción |
| --- | --- | --- |
| id | BIGINT | PK |
| elemento_id | BIGINT | FK |
| unidad_elemento_id | BIGINT | FK, opcional |
| tipo_movimiento | ENUM | NOT NULL |
| cantidad | NUMERIC(12,2) | Mayor que 0 |
| ubicacion_origen_id | BIGINT | FK, opcional |
| ubicacion_destino_id | BIGINT | FK, opcional |
| responsable_id | BIGINT | FK usuarios |
| autorizador_id | BIGINT | FK usuarios, según operación |
| fecha_movimiento | TIMESTAMPTZ | NOT NULL |
| observaciones | TEXT | Opcional |

## Diccionario ampliación aprendiz

| Tabla / campo | Tipo | Restricción / finalidad |
| --- | --- | --- |
| aprendices_fichas.aprendiz_id | BIGINT | PK compuesta, FK usuarios; rol APRENDIZ |
| aprendices_fichas.ficha_id | BIGINT | PK compuesta, FK fichas |
| aprendices_fichas.activo | BOOLEAN | DEFAULT TRUE |
| instructores_fichas.instructor_id | BIGINT | PK compuesta, FK usuarios; rol INSTRUCTOR |
| instructores_fichas.ficha_id | BIGINT | PK compuesta, FK fichas |
| instructores_fichas.activo | BOOLEAN | DEFAULT TRUE |
| Ambas relaciones: fecha_asignacion | TIMESTAMPTZ | NOT NULL; DEFAULT now() |
| solicitudes.instructor_aval_id | BIGINT | FK usuarios; nulo hasta aval |
| solicitudes.estado_aval | VARCHAR(15) | CHECK PENDIENTE/APROBADO/RECHAZADO/NO_REQUERIDO |
| solicitudes.fecha_aval | TIMESTAMPTZ | Nulo hasta decisión |
| solicitudes.observaciones_aval | TEXT | Motivo obligatorio al rechazar |
| incidencias.detalle_prestamo_id | BIGINT | FK detalle_prestamos; permite verificar titular |
| incidencias.estado_validacion | VARCHAR(15) | PENDIENTE/CONFIRMADA/DESCARTADA |
| incidencias.validado_por_id | BIGINT | FK usuarios; administrador/acopio |
| incidencias.fecha_validacion | TIMESTAMPTZ | Fecha de verificación |

## Relaciones de fichas
```mermaid
erDiagram
 USUARIOS ||--o{ APRENDICES_FICHAS : pertenece
 USUARIOS ||--o{ INSTRUCTORES_FICHAS : supervisa
 FICHAS ||--o{ APRENDICES_FICHAS : agrupa
 FICHAS ||--o{ INSTRUCTORES_FICHAS : asigna
 FICHAS ||--o{ SOLICITUDES : relaciona
 USUARIOS ||--o{ SOLICITUDES : solicita
 SOLICITUDES ||--o{ DETALLE_SOLICITUDES : contiene
 PRESTAMOS ||--o{ DETALLE_PRESTAMOS : contiene
 DETALLE_PRESTAMOS ||--o| DEVOLUCIONES : retorna
```
