-- Pruebas de humo para ejecutar DESPUÉS de inventra_ai.sql.
-- No deja registros de prueba: ROLLBACK revierte las filas (las secuencias pueden avanzar).
BEGIN;
DO $$
DECLARE
 v_admin BIGINT; v_acopio BIGINT; v_autor BIGINT; v_instructor BIGINT;
 v_origen BIGINT; v_destino BIGINT; v_ficha BIGINT; v_material BIGINT; v_equipo BIGINT;
 v_unidad BIGINT; v_prestamo BIGINT; v_detalle BIGINT; v_solicitud BIGINT; v_antes NUMERIC; v_despues NUMERIC;
 v_rechazado BOOLEAN;
BEGIN
 SELECT id INTO STRICT v_admin FROM usuarios WHERE correo='admin@inventra.test';
 SELECT id INTO STRICT v_acopio FROM usuarios WHERE correo='acopio@inventra.test';
 SELECT id INTO STRICT v_autor FROM usuarios WHERE correo='autorizador@inventra.test';
 SELECT id INTO STRICT v_instructor FROM usuarios WHERE correo='instructor@inventra.test';
 SELECT id INTO STRICT v_origen FROM ubicaciones WHERE nombre='Centro de Acopio';
 SELECT id INTO STRICT v_destino FROM ubicaciones WHERE nombre='Ambiente 608';
 SELECT id INTO STRICT v_ficha FROM fichas WHERE numero_ficha='DEMO-001';
 SELECT id INTO STRICT v_material FROM elementos WHERE codigo='MT-001';
 SELECT id INTO STRICT v_equipo FROM elementos WHERE codigo='EQ-001';

 -- PA-01: ingreso de una unidad.
 v_unidad:=registrar_ingreso_unidad(v_equipo,'PRUEBA-001',NULL,v_origen,v_acopio,'Prueba');
 IF NOT EXISTS(SELECT 1 FROM unidades_elemento WHERE id=v_unidad AND estado='DISPONIBLE') THEN RAISE EXCEPTION 'PA-01 fallo'; END IF;
 RAISE NOTICE 'OK: ingreso de equipo';

 -- PA-02: préstamo y rechazo de doble préstamo.
 v_solicitud:=crear_solicitud(v_instructor,v_ficha,v_origen,'PRESTAMO','Practica de prueba',jsonb_build_array(jsonb_build_object('elemento_id',v_equipo,'cantidad',1)));
 PERFORM responder_solicitud(v_solicitud,v_autor,TRUE);
 v_prestamo:=registrar_prestamo(v_instructor,v_acopio,v_autor,v_destino,now()+interval '1 day',ARRAY[v_unidad],v_solicitud);
 IF NOT EXISTS(SELECT 1 FROM unidades_elemento WHERE id=v_unidad AND estado='PRESTADO' AND custodio_id=v_instructor) THEN RAISE EXCEPTION 'PA-02 fallo'; END IF;
 v_rechazado:=FALSE;
 BEGIN
  PERFORM registrar_prestamo(v_instructor,v_acopio,v_autor,v_destino,now()+interval '1 day',ARRAY[v_unidad]);
 EXCEPTION WHEN raise_exception THEN v_rechazado:=TRUE;
 END;
 IF NOT v_rechazado THEN RAISE EXCEPTION 'Fallo: doble prestamo permitido'; END IF;
 RAISE NOTICE 'OK: prestamo y bloqueo de doble prestamo';

 -- PA-03: devolución, cierre y rechazo de doble devolución.
 SELECT id INTO STRICT v_detalle FROM detalle_prestamos WHERE prestamo_id=v_prestamo;
 PERFORM registrar_devolucion(v_detalle,v_acopio,v_origen,'DISPONIBLE','Buen estado');
 IF NOT EXISTS(SELECT 1 FROM prestamos WHERE id=v_prestamo AND estado='CERRADO') OR NOT EXISTS(SELECT 1 FROM unidades_elemento WHERE id=v_unidad AND estado='DISPONIBLE') THEN RAISE EXCEPTION 'PA-03 fallo'; END IF;
 v_rechazado:=FALSE;
 BEGIN
  PERFORM registrar_devolucion(v_detalle,v_acopio,v_origen,'DISPONIBLE');
 EXCEPTION WHEN raise_exception THEN v_rechazado:=TRUE;
 END;
 IF NOT v_rechazado THEN RAISE EXCEPTION 'Fallo: doble devolucion permitida'; END IF;
 RAISE NOTICE 'OK: devolucion y cierre';

 -- PA-04: historial completo de la unidad.
 IF (SELECT count(*) FROM v_trazabilidad WHERE unidad_elemento_id=v_unidad)<>3 THEN RAISE EXCEPTION 'PA-04 fallo'; END IF;
 RAISE NOTICE 'OK: historial de ingreso, prestamo y devolucion';

 -- PA-05: nombre obligatorio.
 v_rechazado:=FALSE;
 BEGIN
  INSERT INTO elementos(codigo,nombre,categoria_id,tipo) SELECT 'PRUEBA-SIN-NOMBRE',NULL,categoria_id,'RETORNABLE' FROM elementos WHERE id=v_equipo;
 EXCEPTION WHEN not_null_violation THEN v_rechazado:=TRUE;
 END;
 IF NOT v_rechazado THEN RAISE EXCEPTION 'PA-05 fallo'; END IF;
 RAISE NOTICE 'OK: nombre obligatorio';

 -- Consumo, descuento y fuente del reporte (no prueba descarga Excel/PDF).
 SELECT cantidad INTO STRICT v_antes FROM existencias WHERE elemento_id=v_material AND ubicacion_id=v_origen;
 v_solicitud:=crear_solicitud(v_instructor,v_ficha,v_origen,'CONSUMO','Prueba consumo',jsonb_build_array(jsonb_build_object('elemento_id',v_material,'cantidad',5)));
 PERFORM responder_solicitud(v_solicitud,v_autor,TRUE);
 PERFORM entregar_consumo(v_solicitud,v_acopio);
 SELECT cantidad INTO STRICT v_despues FROM existencias WHERE elemento_id=v_material AND ubicacion_id=v_origen;
 IF v_despues<>v_antes-5 OR NOT EXISTS(SELECT 1 FROM v_reporte_consumos WHERE finalidad='Prueba consumo' AND cantidad=5) THEN RAISE EXCEPTION 'Fallo: consumo o vista de reporte'; END IF;
 RAISE NOTICE 'OK: consumo y datos de reporte';

 -- RN-06: saldo no negativo.
 v_rechazado:=FALSE;
 BEGIN
  UPDATE existencias SET cantidad=-1 WHERE elemento_id=v_material AND ubicacion_id=v_origen;
 EXCEPTION WHEN check_violation THEN v_rechazado:=TRUE;
 END;
 IF NOT v_rechazado THEN RAISE EXCEPTION 'Fallo: saldo negativo permitido'; END IF;
 RAISE NOTICE 'OK: saldo no negativo';

 -- Daños: cierre sin reincorporación a disponibilidad.
 v_prestamo:=registrar_prestamo(v_instructor,v_acopio,v_autor,v_destino,now()+interval '1 day',ARRAY[v_unidad]);
 SELECT id INTO STRICT v_detalle FROM detalle_prestamos WHERE prestamo_id=v_prestamo;
 PERFORM registrar_devolucion(v_detalle,v_acopio,v_origen,'DANADO','Prueba de dano');
 IF NOT EXISTS(SELECT 1 FROM unidades_elemento WHERE id=v_unidad AND estado='DANADO') OR NOT EXISTS(SELECT 1 FROM incidencias WHERE unidad_elemento_id=v_unidad AND tipo='DANO') THEN RAISE EXCEPTION 'Fallo: devolucion danada'; END IF;
 RAISE NOTICE 'OK: dano e incidencia';

 -- Traslado de materiales.
 PERFORM trasladar_consumible(v_material,v_origen,v_destino,2,v_acopio,v_autor,v_acopio);
 IF (SELECT cantidad FROM existencias WHERE elemento_id=v_material AND ubicacion_id=v_origen)<>v_despues-2 THEN RAISE EXCEPTION 'Fallo: traslado'; END IF;
 RAISE NOTICE 'OK: traslado';
 RAISE NOTICE 'TODAS LAS COMPROBACIONES SQL FINALIZARON';
END; $$;
ROLLBACK;
