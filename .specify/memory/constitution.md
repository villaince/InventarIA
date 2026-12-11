# Constitución de Inventra AI

Versión de diseño: 3.0. Fuente: documento SDD del equipo.


## Principios

| Principio | Regla de desarrollo |
| --- | --- |
| C-01 · Especificación primero | No implementar una función sin requisito y criterios de aceptación identificados. Los cambios se reflejan en especificación, plan y pruebas. |
| C-02 · Seguridad | JWT y autorización en el servidor; contraseña con hash seguro; secretos en variables de entorno, nunca en Git. No confiar en un rol enviado por el cliente. |
| C-03 · Integridad | Operaciones de préstamo, devolución, consumo y traslado atómicas; impedir saldos negativos y préstamos simultáneos. |
| C-04 · Trazabilidad | Conservar usuario, fecha, acción y movimiento. No borrar el historial para corregir errores. |
| C-05 · IA controlada | La IA utiliza funciones de consulta permitidas, respeta roles y no modifica datos. Minimizar datos personales enviados a servicios externos. |
| C-06 · Calidad verificable | Pruebas positivas y negativas por operación crítica; revisión de contratos y documentación de errores. |
| C-07 · Simplicidad | FastAPI modular, React y PostgreSQL; priorizar el MVP de ocho horas. No incorporar infraestructura innecesaria. |
| C-08 · Control de versiones | Cambios pequeños y revisables; mantener especificaciones, SQL, código y pruebas sincronizados. |

## Control de cambios
Actualizar especificación, contrato, tarea y prueba antes de modificar un comportamiento. No marcar tareas sin evidencia.
