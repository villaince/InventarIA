# Tareas SDD

Ninguna tarea se considera terminada por existir una carpeta. Marcar al verificar la evidencia.

- [ ] **T01 · Todos** — Revisar constitución, alcance y decisiones. — — / especificación aprobada
- [ ] **T02 · E2** — Migrar SQL a 18 tablas; rol APRENDIZ, aval, reportes y restricciones; ejecutar pruebas. — T01 / migración y PC-13–18
- [ ] **T03 · E1** — Configurar FastAPI, conexión, JWT y roles (SPEC-06,07). — T01, T02 / PC-07
- [ ] **T04 · E2** — Catálogo, edición de elementos propios, fichas y asignaciones, ingresos y consultas (SPEC-01,02,08,18,19,22). — T02, T03 / PA-01,05; TP-01; PC-01,02,09
- [ ] **T05 · E3** — Solicitudes, aval, autorización y consumo (SPEC-09,10,11,20,23,24,27). — T03,T04 / PC-02,10
- [ ] **T06 · E3** — Préstamos, devoluciones e incidencias (SPEC-03,04,13,25,26). — T05 / PA-02,03; PC-03,04
- [ ] **T07 · E2** — Traslados y trazabilidad (SPEC-05,12). — T04,T06 / PA-04; PC-05
- [ ] **T08 · E4** — Frontend y navegación de cinco roles; portal y bandeja de avales (SPEC-01–15,18–20,22–28). — T03 y contratos / pruebas UI
- [ ] **T09 · E4/E5** — Dashboard, filtros y reporte (SPEC-14,15). — T04,T06 / PC-06; PA-06
- [ ] **T10 · E5** — Asistente IA con alcance por rol, respuesta SQL para stock bajo y predicción semanal; alertas personales (SPEC-16,17,21,28). — T03,T07 / PC-08,11,12,20
- [ ] **T11 · Todos** — Integración, pruebas, correcciones y despliegue. — T03–T10 obligatorias / Anexos A–D
- [ ] **T12 · E1/E3/E4** — Integrar aprendiz, asignaciones, avales y aislamiento por ficha/propietario (SPEC-22–28). — T02–T06 / PC-13–20

## Definición de terminado
- Contrato y criterios de aceptación satisfechos.
- Pruebas positivas y negativas ejecutadas.
- Permisos, integridad y trazabilidad verificados.
- Revisión del equipo y documentación actualizada.

## Avance T03 (parcial)
- Autenticación, perfil, cierre de sesión persistente y autorización por rol: código y pruebas locales.
- Consulta administrativa de usuarios: código y pruebas locales.
- Pendiente: creación y modificación de usuarios, validación con PostgreSQL real y revisión del equipo. No marcar T03 completa.

## Avance 0.3.0
Módulos del MVP incluidos. Ver `estado-implementacion.md` y README para alcance exacto, diferencias y evidencia. 27 pruebas locales ejecutadas; queda pendiente integración PostgreSQL, frontend, Gemini y revisión del equipo.
