# Plan técnico

## Arquitectura
React + TypeScript → FastAPI → servicios → repositorios → PostgreSQL. Gemini se consume exclusivamente desde el backend.

### 6.2. Arquitectura de software

Utilizaremos una arquitectura monolítica modular por capas, evitando la complejidad de los microservicios debido al tiempo disponible en la Hackathon.

Figura 2. Arquitectura cliente-servidor y servicios de integración.

Gemini se integra mediante un servicio del backend con acceso controlado a información de consulta.

## Estados y navegación

| Entidad | Estados |
| --- | --- |
| Unidad de equipo | Disponible, Prestado, Dañado, Perdido, Dado de baja |
| Solicitud | Pendiente, Autorizada, Rechazada, Entregada, Cancelada |
| Préstamo | Pendiente, Cerrado |
| Incidencia | Abierta, En revisión, Resuelta |
| Usuario | Activo, Inactivo |
| Aval académico | PENDIENTE, APROBADO, RECHAZADO, NO_REQUERIDO |
| Validación del reporte | PENDIENTE, CONFIRMADA, DESCARTADA |

| Rol | Opciones del menú |
| --- | --- |
| Administrador | Dashboard; usuarios; inventario; categorías; ubicaciones; fichas; préstamos; movimientos; reportes; asistente IA. |
| Encargado de acopio | Dashboard; inventario; ingresos; salidas; préstamos; devoluciones; traslados; incidencias; reportes; asistente IA. |
| Autorizador | Dashboard; inventario; solicitudes pendientes; historial; reportes; asistente IA. |
| Instructor | Inicio; inventario; solicitudes propias; préstamos propios; avales pendientes; seguimiento de fichas asignadas; reportar daños; asistente IA. |
| Aprendiz | Inicio; recursos; solicitar materiales/préstamos; mis solicitudes; mis préstamos; reportar daños; alertas personales si disponibles; asistente IA. |

| Vista | Contenido y acciones |
| --- | --- |
| Portal del aprendiz | Recursos disponibles; ficha activa; solicitar cantidad y finalidad; estado del aval y de autorización; mis préstamos y fechas; reportar daño; cancelar pendiente. |
| Bandeja del instructor | Filtro por ficha asignada; solicitudes pendientes de aval; verificar finalidad y cantidad; aprobar/rechazar con motivo; seguimiento de préstamos de sus fichas. |
| Autorizador | Solo solicitudes de instructor sin aval requerido o de aprendiz con aval aprobado; aprobar/rechazar. |
| Acopio | Solo solicitudes autorizadas para entrega; verificar stock; registrar receptor, devolución e incidencias. |

## Cronograma

| Horario | Actividad |
| --- | --- |
| 8:00–9:00 | Análisis, arquitectura y base de datos |
| 9:00–11:00 | Desarrollo de módulos principales |
| 11:00–12:00 | Préstamos, devoluciones e integración |
| 12:00–12:30 | Almuerzo |
| 12:30–14:00 | Dashboard, IA y reportes |
| 14:00–15:00 | Pruebas y correcciones |
| 15:00–16:00 | Despliegue y sustentación |

## Estrategia de implementación
1. Ejecutar SQL y pruebas.
2. Autenticación y autorización (identidad del JWT, no del cuerpo de la solicitud).
3. Catálogo, fichas y membresías.
4. Solicitudes, aval, autorización y entrega en transacciones.
5. Préstamos, devolución, incidencias y auditoría.
6. Frontend, dashboard, reportes e IA con permisos.
7. Ejecutar pruebas y validar el MVP.

## Flujo de solicitud
```mermaid
flowchart TD
 A[Solicitud] --> B{Rol}
 B -->|Aprendiz| C[Aval del instructor de la ficha]
 B -->|Instructor| D[Autorización institucional]
 C -->|Aprobado| D
 C -->|Rechazado| R[Rechazada]
 D -->|Aprobada| E[Acopio verifica disponibilidad]
 D -->|Rechazada| R
 E --> F[Entrega y auditoría]
```
