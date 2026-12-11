-- Actualiza la función de préstamo en una base de cinco roles instalada.
-- La búsqueda del rol usa un alias distinto de la variable de unidad u.

CREATE OR REPLACE FUNCTION registrar_prestamo(p_receptor BIGINT,p_entregador BIGINT,p_autorizador BIGINT,p_destino BIGINT,p_fecha_prevista TIMESTAMPTZ,p_unidades BIGINT[],p_solicitud BIGINT DEFAULT NULL,p_observaciones TEXT DEFAULT NULL)
RETURNS BIGINT LANGUAGE plpgsql AS $$
DECLARE s solicitudes%ROWTYPE; u unidades_elemento%ROWTYPE; v_id BIGINT; v_detalle BIGINT; v_unidad BIGINT;
BEGIN
 PERFORM validar_usuario(p_receptor);
 IF p_solicitud IS NULL AND EXISTS(SELECT 1 FROM usuarios receptor JOIN roles r ON r.id=receptor.rol_id WHERE receptor.id=p_receptor AND r.nombre='APRENDIZ') THEN
  RAISE EXCEPTION 'El aprendiz requiere solicitud y aval aprobado' USING ERRCODE='42501';
 END IF;
 PERFORM validar_usuario(p_entregador,ARRAY['ADMINISTRADOR','ACOPIO']);
 PERFORM validar_usuario(p_autorizador,ARRAY['ADMINISTRADOR','AUTORIZADOR']);
 PERFORM validar_ubicacion(p_destino);
 IF p_fecha_prevista IS NULL OR p_fecha_prevista<now() THEN RAISE EXCEPTION 'Fecha prevista invalida'; END IF;
 IF coalesce(cardinality(p_unidades),0)=0 OR array_position(p_unidades,NULL::BIGINT) IS NOT NULL THEN RAISE EXCEPTION 'Seleccione unidades validas'; END IF;
 IF (SELECT count(DISTINCT x) FROM unnest(p_unidades) AS a(x))<>cardinality(p_unidades) THEN RAISE EXCEPTION 'Unidades repetidas'; END IF;
 IF p_solicitud IS NOT NULL THEN
  SELECT * INTO s FROM solicitudes WHERE id=p_solicitud FOR UPDATE;
  IF NOT FOUND OR s.estado<>'AUTORIZADA' OR s.estado_aval NOT IN ('APROBADO','NO_REQUERIDO') OR (s.estado_aval<>'APROBADO' AND EXISTS(SELECT 1 FROM usuarios receptor JOIN roles r ON r.id=receptor.rol_id WHERE receptor.id=p_receptor AND r.nombre='APRENDIZ')) OR s.tipo<>'PRESTAMO' OR s.solicitante_id<>p_receptor OR s.autorizador_id<>p_autorizador THEN RAISE EXCEPTION 'Solicitud de prestamo no autorizada o responsables incorrectos'; END IF;
 END IF;
 -- Bloqueo en orden estable: evita prestar simultáneamente la misma unidad.
 FOR v_unidad IN SELECT x FROM unnest(p_unidades) AS a(x) ORDER BY x LOOP
  SELECT * INTO u FROM unidades_elemento WHERE id=v_unidad FOR UPDATE;
  IF NOT FOUND OR u.estado<>'DISPONIBLE' THEN RAISE EXCEPTION 'Unidad % no disponible',v_unidad; END IF;
  PERFORM validar_elemento(u.elemento_id,'RETORNABLE');
  PERFORM validar_ubicacion(u.ubicacion_id);
  IF p_solicitud IS NOT NULL AND u.ubicacion_id<>s.ubicacion_id THEN RAISE EXCEPTION 'Unidad fuera de la ubicacion solicitada'; END IF;
 END LOOP;
 IF p_solicitud IS NOT NULL THEN
  IF EXISTS (
   SELECT 1 FROM (
    SELECT elemento_id,count(*)::NUMERIC AS cantidad FROM unidades_elemento WHERE id=ANY(p_unidades) GROUP BY elemento_id
   ) a FULL JOIN (SELECT elemento_id,cantidad FROM detalle_solicitudes WHERE solicitud_id=p_solicitud) b USING(elemento_id)
   WHERE a.cantidad IS DISTINCT FROM b.cantidad
  ) THEN RAISE EXCEPTION 'Las unidades no coinciden con el detalle autorizado'; END IF;
 END IF;
 INSERT INTO prestamos(solicitud_id,receptor_id,entregador_id,autorizador_id,ubicacion_destino_id,fecha_prevista_devolucion,observaciones)
 VALUES(p_solicitud,p_receptor,p_entregador,p_autorizador,p_destino,p_fecha_prevista,p_observaciones) RETURNING id INTO v_id;
 FOR u IN SELECT * FROM unidades_elemento WHERE id=ANY(p_unidades) ORDER BY id LOOP
  INSERT INTO detalle_prestamos(prestamo_id,unidad_elemento_id,ubicacion_origen_id) VALUES(v_id,u.id,u.ubicacion_id) RETURNING id INTO v_detalle;
  UPDATE unidades_elemento SET estado='PRESTADO',custodio_id=p_receptor,ubicacion_id=p_destino WHERE id=u.id;
  INSERT INTO movimientos(elemento_id,unidad_elemento_id,tipo_movimiento,cantidad,ubicacion_origen_id,ubicacion_destino_id,responsable_id,autorizador_id,custodio_id,solicitud_id,detalle_prestamo_id,observaciones)
  VALUES(u.elemento_id,u.id,'PRESTAMO',1,u.ubicacion_id,p_destino,p_entregador,p_autorizador,p_receptor,p_solicitud,v_detalle,p_observaciones);
 END LOOP;
 IF p_solicitud IS NOT NULL THEN UPDATE solicitudes SET estado='ENTREGADA' WHERE id=p_solicitud; END IF;
 RETURN v_id;
END; $$;
