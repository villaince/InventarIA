# Clarificaciones

Decisiones propuestas en el documento, sujetas a validación por el equipo.


## Decisiones

| ID / tema | Decisión propuesta y condición |
| --- | --- |
| CL-01 · Roles | Cinco roles: administrador, acopio, autorizador, instructor y aprendiz. El aval académico es previo a la autorización institucional; solo administrador/autorizador aprueban la salida. |
| CL-02 · Recursos | Consumibles por saldo y retornables por unidad física única. |
| CL-03 · Entrega | Solicitud autorizada no reserva stock; comprobar disponibilidad al entregar. El SQL admite préstamo directo con autorizador identificado; la API debe comprobar autorización real, no aceptar un ID como única evidencia. |
| CL-04 · Devolución | Por unidad; devolución parcial mantiene préstamo pendiente. Daño o pérdida exige observación; pérdida cierra por incidencia, no retorno físico. |
| CL-05 · MVP | Dashboard y uso de IA son obligatorios por las condiciones generales, aunque la predicción es opcional. |
| CL-06 · Pendientes | Confirmar política de cancelación, baja, reparación, vigencia de autorización y acceso a datos personales antes de implementar esas operaciones. |
| CL-07 · Fichas y aval | Aprendiz con ficha activa; instructor asignado a esa ficha. Solicitud de instructor: aval NO_REQUERIDO. Solicitud de aprendiz: aval PENDIENTE. No hay reserva de saldo al avalar. |
| CL-08 · Privacidad | Instructor consulta sus registros y los de aprendices de sus fichas asignadas; aprendiz solo los propios. No se exponen credenciales ni datos personales innecesarios. |

## Pendientes técnicos
- Confirmar el diseño de revocación efectiva de JWT (no existe una tabla de sesiones en el SQL actual).
- Implementar y probar el reporte de daños sin alterar estado oficial.
- Validar la migración y los scripts SQL en PostgreSQL real.
- Mantener los IDs originales de RF y SPEC; son series distintas y se relacionan por trazabilidad, no por coincidencia numérica.
