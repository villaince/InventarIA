# Estado de implementación 0.3.0
Se conserva la especificación original como objetivo; el código del MVP no implica aceptación definitiva. Swagger (/docs) describe los contratos implementados.

| Módulo | Código | Validación pendiente |
|---|---|---|
| T03 autenticación/usuarios | JWT, perfil, logout persistente, creación, listado y estado | PostgreSQL, revisión |
| T04 catálogo/fichas | Consultas, creación, asignaciones e ingresos | SQL y UI |
| T05 solicitudes | Creación, aval, autorización, cancelación y entrega de consumos | pruebas integrales |
| T06 préstamo/devolución | Entrega por solicitud, detalle, devolución por unidad, reporte de daño, revisión | PostgreSQL y UI |
| T07 traslados | autorización registrada y ejecución única, historial | PostgreSQL concurrente |
| T08 frontend | paneles por rol con rutas protegidas, filtros de inventario, solicitudes con varios recursos, detalle y acciones por estado | revisión del equipo |
| T09 dashboard/reportes | indicadores por alcance, exportación CSV | PostgreSQL, navegador |
| T10 IA | consultas agregadas autorizadas, resumen Gemini opcional, análisis local identificado | credencial y modelo reales |
| T12 aprendiz | propietario, alcance instructor por ficha, aval en SQL | integración con cinco usuarios |

## Desviaciones conscientes del MVP
- `PATCH /usuarios/{id}` solo actualiza `activo`; no permite cambio de rol. Se conserva la separación de privilegios.
- `/prestamos` requiere solicitud autorizada en la API. Las funciones SQL anteriores admiten préstamo directo para personal no aprendiz; esta ruta es más restrictiva.
- `/movimientos/traslados/autorizar` crea autorización ligada a datos concretos y al JWT. `/movimientos/traslados` requiere el ID de esa autorización y no permite reutilizarla.
- Reporte CSV descargable, compatible con Excel. PDF/XLSX no implementados.
- Historial general limitado al personal de administración, acopio y autorización; consultas de préstamos/solicitudes de instructor y aprendiz tienen filtros de alcance.
- El asistente selecciona consultas predeterminadas según la pregunta. Para predicción, calcula un promedio semanal y un rango descriptivo a partir de cuatro semanas de consumo autorizado. Las alertas están disponibles dentro de la aplicación.
- El CSV rechaza rangos invertidos. Las asignaciones rechazan un estado repetido y permiten cambios de estado. El alcance del instructor se limita a sus propios registros y los de aprendices de sus fichas activas.

## Verificación de RF-09, RF-18, RF-22 y RF-25

Pasaron los 28 casos de aceptación ejecutados con FastAPI y PostgreSQL 18 en una base temporal, las 33 pruebas de Python, ambos scripts SQL y la compilación del frontend. Para RF-07 se comprobó además el dashboard de Acopio en Chrome.
- El dashboard conserva sus indicadores globales o personales según el rol. El inventario admite filtros por nombre o código, categoría y ubicación. El instructor y el aprendiz pueden incluir varios recursos en una solicitud.
- El registro de préstamos usa un alias diferenciado en la consulta del receptor para evitar un conflicto con la variable de unidad en PL/pgSQL. Las bases de cinco roles ya instaladas pueden aplicar `database/inventra_ai_corregir_prestamos.sql`.
- Se verificaron con datos de demostración la compilación de TypeScript y Vite, las 27 pruebas de Python y ambos scripts SQL en PostgreSQL 18. En Chrome se probaron el acceso por rol, el préstamo con aval, la devolución por unidad, el reporte de daño, la solicitud de varios consumibles, el traslado autorizado y el asistente en modo SQL local (PC-02–05,07–08,10,14–18). La validación con una clave real de Gemini sigue pendiente.
