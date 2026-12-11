# Instrucciones para agentes de desarrollo
1. Leer `.specify/memory/constitution.md` y `specs/001-inventra-ai/spec.md` antes de cambiar código.
2. Consultar plan, contratos, SQL y pruebas de aceptación. No inventar columnas ni permisos.
3. Implementar solo la tarea solicitada; indicar SPEC y pruebas relacionadas.
4. La identidad proviene del token verificado; aplicar filtros de propiedad/ficha en el servidor. El aprendiz necesita aval de un instructor de su ficha antes de autorización y entrega.
5. Nunca incluir secretos ni cambiar las existencias fuera de una operación transaccional auditada.
6. Si hay contradicción entre SQL y especificación, documentarla y resolverla antes de implementar. No afirmar que una prueba pasó sin ejecutarla.
