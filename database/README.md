# PostgreSQL
En pgAdmin, crear `inventra_ai` desde una conexión a la base `postgres`:
```sql
CREATE DATABASE inventra_ai;
```
Abrir Query Tool de `inventra_ai` y ejecutar los scripts correspondientes:
- `inventra_ai_5_roles.sql` para una base nueva y vacía.
- `inventra_ai_instalacion_completa.sql` como alternativa para una base nueva y vacía cuando se quieren cargar también los datos ampliados de demostración.
- `inventra_ai_migracion_5_roles.sql` si ya se instaló la versión de 16 tablas con datos de ejemplo. Realizar backup antes.
- `inventra_ai_corregir_prestamos.sql` y `inventra_ai_corregir_asignaciones.sql` si ya instalaste una versión anterior de cinco roles. Actualizan las funciones y conservan las tablas y los datos.

La edición usa la tabla `auditoria` existente para identificar al creador. El administrador también puede editar referencias sin creador registrado, como las cargadas por SQL.

Ejecutar después `inventra_ai_pruebas.sql` y `inventra_ai_pruebas_5_roles.sql` por separado. Ambos scripts pasaron en una base temporal de PostgreSQL 18.

Los scripts contienen cuentas ficticias de demostración con contraseña común; nunca desplegarlas en producción. La API debe utilizar una cuenta de base de datos con privilegios mínimos al desplegarse.
