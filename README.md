# Inventra AI — MVP integrado (SDD)
Gestión de recursos de formación · Caso 1 · Hackathon SENA.

Este ZIP reúne el proyecto inicial, la actualización de autenticación y los módulos de negocio del MVP. No es una versión certificada para producción. El SQL de cinco roles y sus pruebas son los originales; la API usa las funciones transaccionales de PostgreSQL y conserva las 18 tablas.

## Instalación (Windows / PowerShell)
Si ya tienes una base de cinco roles, aplica `database/inventra_ai_corregir_prestamos.sql` y `database/inventra_ai_corregir_asignaciones.sql` para actualizar las funciones de préstamos y de asignación. Conserva el `.env` y el entorno virtual.

Para una instalación vacía crea `inventra_ai` en pgAdmin y ejecuta `database/inventra_ai_5_roles.sql` en esa base. Si tienes las 16 tablas anteriores, usa solo `inventra_ai_migracion_5_roles.sql`. Haz copia de seguridad antes de migrar. Ejecuta ambos archivos de pruebas SQL en una base de pruebas.

```powershell
cd backend
py -3.12 -m venv .venv # solo si no existe
.\.venv\Scripts\Activate.ps1
python -m pip install --only-binary=:all: -r requirements.txt
Copy-Item .env.example .env # SOLO si no existe .env
python -c "import secrets; print(secrets.token_hex(32))"
```
Edita `.env`: DATABASE_URL, FRONTEND_ORIGIN, JWT_SECRET (32 bytes como mínimo), GEMINI_API_KEY y GEMINI_MODEL (un modelo habilitado en tu cuenta). No se necesita clave Gemini para ejecutar el resto del sistema. Sin clave o ante error se muestra análisis local SQL claramente identificado, no una respuesta generativa. Los datos enviados a Gemini están limitados a los resultados permitidos; usa datos de demostración y no introduzcas información sensible en las preguntas.

```powershell
python -m uvicorn main:app --reload --port 8000
```
- Swagger: http://localhost:8000/docs
- Conexión: http://localhost:8000/health/db

En otra terminal, desde la raíz:
```powershell
cd frontend
Copy-Item .env.example .env # SOLO si no existe
npm install
npm run dev
```
Abre http://127.0.0.1:4173. Para compilar: `npm run build`.

## Cuentas demo (contraseña Inventra2026!)
- admin@inventra.test
- acopio@inventra.test
- autorizador@inventra.test
- instructor@inventra.test
- aprendiz@inventra.test
Cambia estas credenciales antes de usar datos reales. La sesión se mantiene al recargar la pestaña y termina al cerrar sesión, cerrar la pestaña o expirar el token.

## Demostración de extremo a extremo
1. **Aprendiz**. Abre **Nueva solicitud**, selecciona la ficha DEMO-001, la ubicación y los equipos. Consulta el avance en **Mis solicitudes**.
2. **Instructor**. Abre **Avales pendientes**, revisa el detalle y registra el aval. Las solicitudes propias pasan directamente a autorización.
3. **Autorizador**. Abre **Por autorizar** y decide sobre la solicitud avalada.
4. **Acopio**. Abre **Entregas autorizadas** y revisa el detalle. Para un préstamo, selecciona las unidades disponibles, el destino y la fecha de devolución. Para un consumo, confirma la entrega de materiales en la misma bandeja.
5. **Aprendiz**. Abre **Mis préstamos** para consultar el detalle y reportar daños por unidad. Consulta el seguimiento en **Mis reportes**.
6. **Acopio**. Revisa el reporte en **Incidencias** y registra la devolución por unidad en **Préstamos y devoluciones**. El préstamo se cierra cuando se resuelven todas las unidades.
7. **Administrador**. Consulta el dashboard, la trazabilidad y el reporte CSV. Prueba «Predice el consumo de MT-001 para los próximos siete días». El asistente estima con cuatro semanas registradas o indica que falta historial.
8. **Traslados**. El autorizador registra el recurso, el destino, el custodio y la cantidad si corresponde. Acopio confirma la ejecución desde las autorizaciones pendientes de **Traslados**.

## Alcance y verificación
- Código disponible: JWT, cinco roles, usuarios (crear/listar/activar/desactivar), categorías, ubicaciones, fichas, asignaciones, inventario, ingresos, solicitudes, avales, autorizaciones, cancelación, consumos, préstamos, devoluciones, incidencias, traslado autorizado, historial, dashboard, CSV, alertas y asistente.
- Los paneles por rol incluyen filtros de inventario por nombre o código, categoría y ubicación, solicitudes con varios recursos y exportación de consumos en CSV para el personal autorizado. Acopio registra el estado físico al recibir cada unidad. El asistente responde con consultas predefinidas y resúmenes según el rol.
- Se verificó la compilación del frontend, las 27 pruebas de Python y ambos scripts de pruebas SQL en PostgreSQL 18. En Chrome se comprobó el acceso por rol, el recorrido de solicitud, aval, autorización, préstamo, reporte de daño y devolución, además de la solicitud de varios recursos, consumo, traslado y asistente con datos de demostración.
- No se ha cambiado el modelo físico de 18 tablas. El seguimiento de autorizaciones de traslados utiliza auditoría. No se ha instalado GitHub Spec Kit; se conserva la estructura y los documentos SDD, con tareas sin marcar hasta validar evidencia.

```powershell
cd backend
python -m pytest -v
```

## SDD
Consulta `.specify/memory/constitution.md`, `specs/001-inventra-ai/spec.md`, `plan.md`, `tasks.md`, `contracts/api.md` y `acceptance-tests.md`. Lee `estado-implementacion.md` para diferencias entre la especificación original y el MVP. El Word actualizado a cinco roles se conserva en `documentation/`. No se considera cerrada una tarea hasta cumplir sus criterios, probar en PostgreSQL y realizar la revisión del equipo.
