-- Inventra AI | Migracion 001 | SDD v3.0: cinco roles.
-- Ejecutar UNA VEZ sobre inventra_ai con el SQL original instalado. No borra datos.
BEGIN;
INSERT INTO roles(nombre,descripcion) VALUES ('APRENDIZ','Solicita recursos con aval academico');
CREATE TABLE aprendices_fichas (
 aprendiz_id BIGINT NOT NULL REFERENCES usuarios(id),
 ficha_id BIGINT NOT NULL REFERENCES fichas(id),
 activo BOOLEAN NOT NULL DEFAULT TRUE,
 PRIMARY KEY(aprendiz_id,ficha_id)
);
CREATE TABLE instructores_fichas (
 instructor_id BIGINT NOT NULL REFERENCES usuarios(id),
 ficha_id BIGINT NOT NULL REFERENCES fichas(id),
 activo BOOLEAN NOT NULL DEFAULT TRUE,
 PRIMARY KEY(instructor_id,ficha_id)
);
CREATE INDEX idx_aprendices_ficha ON aprendices_fichas(ficha_id) WHERE activo;
CREATE INDEX idx_instructores_ficha ON instructores_fichas(ficha_id) WHERE activo;
CREATE FUNCTION validar_membresia_ficha() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.activo THEN
  IF TG_TABLE_NAME='aprendices_fichas' THEN
   PERFORM validar_usuario(NEW.aprendiz_id,ARRAY['APRENDIZ']);
  ELSE
   PERFORM validar_usuario(NEW.instructor_id,ARRAY['INSTRUCTOR']);
  END IF;
  IF NOT EXISTS(SELECT 1 FROM fichas WHERE id=NEW.ficha_id AND activo) THEN
   RAISE EXCEPTION 'Ficha inexistente o inactiva';
  END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER trg_aprendiz_ficha BEFORE INSERT OR UPDATE ON aprendices_fichas FOR EACH ROW EXECUTE FUNCTION validar_membresia_ficha();
CREATE TRIGGER trg_instructor_ficha BEFORE INSERT OR UPDATE ON instructores_fichas FOR EACH ROW EXECUTE FUNCTION validar_membresia_ficha();
ALTER TABLE solicitudes
 ADD COLUMN estado_aval VARCHAR(15) NOT NULL DEFAULT 'NO_REQUERIDO',
 ADD COLUMN instructor_aval_id BIGINT REFERENCES usuarios(id),
 ADD COLUMN fecha_aval TIMESTAMPTZ,
 ADD COLUMN observaciones_aval TEXT;
-- El CHECK anterior obliga a que todo rechazo tenga autorizador. Sustituirlo.
DO $$
DECLARE nombre TEXT;
BEGIN
 SELECT conname INTO STRICT nombre FROM pg_constraint
 WHERE conrelid='solicitudes'::regclass AND contype='c'
 AND pg_get_constraintdef(oid) LIKE '%autorizador_id%' AND pg_get_constraintdef(oid) LIKE '%fecha_respuesta%';
 EXECUTE format('ALTER TABLE solicitudes DROP CONSTRAINT %I',nombre);
END; $$;
ALTER TABLE solicitudes ADD CONSTRAINT ck_aval_estado CHECK (estado_aval IN ('NO_REQUERIDO','PENDIENTE','APROBADO','RECHAZADO')),
 ADD CONSTRAINT ck_aval_datos CHECK (
  (estado_aval IN ('NO_REQUERIDO','PENDIENTE') AND instructor_aval_id IS NULL AND fecha_aval IS NULL)
  OR (estado_aval IN ('APROBADO','RECHAZADO') AND instructor_aval_id IS NOT NULL AND fecha_aval IS NOT NULL)),
 ADD CONSTRAINT ck_aval_rechazo CHECK (estado_aval <> 'RECHAZADO' OR (estado='RECHAZADA' AND autorizador_id IS NULL AND fecha_respuesta IS NULL AND coalesce(btrim(observaciones_aval),'')<>'')),
 ADD CONSTRAINT ck_autorizacion_aval CHECK (estado NOT IN ('AUTORIZADA','ENTREGADA') OR estado_aval IN ('APROBADO','NO_REQUERIDO')),
 ADD CONSTRAINT ck_decision_institucional CHECK (estado NOT IN ('AUTORIZADA','RECHAZADA','ENTREGADA') OR estado_aval='RECHAZADO' OR (autorizador_id IS NOT NULL AND fecha_respuesta IS NOT NULL AND estado_aval IN ('APROBADO','NO_REQUERIDO')));
CREATE INDEX idx_solicitudes_ficha_aval ON solicitudes(ficha_id,estado_aval,estado);
-- Asignacion administrativa, con auditoria. No se eliminan membresias: se desactivan.
CREATE FUNCTION asignar_usuario_ficha(p_admin BIGINT,p_usuario BIGINT,p_ficha BIGINT,p_activo BOOLEAN DEFAULT TRUE)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE v_rol TEXT;
BEGIN
 PERFORM validar_usuario(p_admin,ARRAY['ADMINISTRADOR']);
 PERFORM validar_usuario(p_usuario,ARRAY['APRENDIZ','INSTRUCTOR']);
 IF p_activo IS NULL THEN RAISE EXCEPTION 'Estado requerido'; END IF;
 SELECT r.nombre INTO STRICT v_rol FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE u.id=p_usuario;
 IF v_rol='APRENDIZ' THEN
  INSERT INTO aprendices_fichas(aprendiz_id,ficha_id,activo) VALUES(p_usuario,p_ficha,p_activo)
  ON CONFLICT(aprendiz_id,ficha_id) DO UPDATE SET activo=EXCLUDED.activo
  WHERE aprendices_fichas.activo IS DISTINCT FROM EXCLUDED.activo;
 ELSE
  INSERT INTO instructores_fichas(instructor_id,ficha_id,activo) VALUES(p_usuario,p_ficha,p_activo)
  ON CONFLICT(instructor_id,ficha_id) DO UPDATE SET activo=EXCLUDED.activo
  WHERE instructores_fichas.activo IS DISTINCT FROM EXCLUDED.activo;
 END IF;
 IF NOT FOUND THEN RAISE EXCEPTION 'La asignacion ya tiene el estado solicitado'; END IF;
 INSERT INTO auditoria(usuario_id,accion,tabla,registro_id,detalles) VALUES(p_admin,'ASIGNAR_FICHA','usuarios',p_usuario,jsonb_build_object('ficha_id',p_ficha,'activo',p_activo));
END; $$;
CREATE FUNCTION avalar_solicitud(p_solicitud BIGINT,p_instructor BIGINT,p_aprobar BOOLEAN,p_observaciones TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE s solicitudes%ROWTYPE;
BEGIN
 PERFORM validar_usuario(p_instructor,ARRAY['INSTRUCTOR']);
 IF p_aprobar IS NULL OR (NOT p_aprobar AND coalesce(btrim(p_observaciones),'')='') THEN RAISE EXCEPTION 'Decision y motivo de rechazo requeridos'; END IF;
 SELECT * INTO s FROM solicitudes WHERE id=p_solicitud FOR UPDATE;
 IF NOT FOUND OR s.estado<>'PENDIENTE' OR s.estado_aval<>'PENDIENTE' THEN RAISE EXCEPTION 'Solicitud no pendiente de aval'; END IF;
 PERFORM validar_usuario(s.solicitante_id,ARRAY['APRENDIZ']);
 IF NOT EXISTS(SELECT 1 FROM instructores_fichas i JOIN fichas f ON f.id=i.ficha_id WHERE i.instructor_id=p_instructor AND i.ficha_id=s.ficha_id AND i.activo AND f.activo)
 OR NOT EXISTS(SELECT 1 FROM aprendices_fichas a WHERE a.aprendiz_id=s.solicitante_id AND a.ficha_id=s.ficha_id AND a.activo) THEN
  RAISE EXCEPTION 'Sin permiso sobre la ficha' USING ERRCODE='42501';
 END IF;
 UPDATE solicitudes SET estado_aval=CASE WHEN p_aprobar THEN 'APROBADO' ELSE 'RECHAZADO' END,
 instructor_aval_id=p_instructor,fecha_aval=now(),observaciones_aval=p_observaciones,
 estado=CASE WHEN p_aprobar THEN 'PENDIENTE' ELSE 'RECHAZADA' END WHERE id=s.id;
 INSERT INTO auditoria(usuario_id,accion,tabla,registro_id,detalles) VALUES(p_instructor,CASE WHEN p_aprobar THEN 'AVALAR' ELSE 'RECHAZAR_AVAL' END,'solicitudes',s.id,jsonb_build_object('observaciones',p_observaciones));
END; $$;
CREATE FUNCTION cancelar_solicitud(p_solicitud BIGINT,p_solicitante BIGINT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
 PERFORM validar_usuario(p_solicitante,ARRAY['APRENDIZ','INSTRUCTOR']);
 UPDATE solicitudes SET estado='CANCELADA' WHERE id=p_solicitud AND solicitante_id=p_solicitante AND estado='PENDIENTE';
 IF NOT FOUND THEN RAISE EXCEPTION 'Solicitud no cancelable o fuera de alcance'; END IF;
 INSERT INTO auditoria(usuario_id,accion,tabla,registro_id) VALUES(p_solicitante,'CANCELAR','solicitudes',p_solicitud);
END; $$;
CREATE OR REPLACE FUNCTION crear_solicitud(p_solicitante BIGINT,p_ficha BIGINT,p_ubicacion BIGINT,p_tipo TEXT,p_finalidad TEXT,p_detalles JSONB)
RETURNS BIGINT LANGUAGE plpgsql AS $$
DECLARE v_id BIGINT; d RECORD; v_saldo NUMERIC; v_rol TEXT;
BEGIN
 PERFORM validar_usuario(p_solicitante,ARRAY['INSTRUCTOR','APRENDIZ']);
 SELECT r.nombre INTO STRICT v_rol FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE u.id=p_solicitante;
 PERFORM validar_ubicacion(p_ubicacion);
 IF NOT EXISTS(SELECT 1 FROM fichas WHERE id=p_ficha AND activo) THEN RAISE EXCEPTION 'Ficha invalida'; END IF;
 IF v_rol='APRENDIZ' AND NOT EXISTS(SELECT 1 FROM aprendices_fichas WHERE aprendiz_id=p_solicitante AND ficha_id=p_ficha AND activo) THEN
  RAISE EXCEPTION 'Aprendiz fuera de su ficha' USING ERRCODE='42501';
 ELSIF v_rol='INSTRUCTOR' AND NOT EXISTS(SELECT 1 FROM instructores_fichas WHERE instructor_id=p_solicitante AND ficha_id=p_ficha AND activo) THEN
  RAISE EXCEPTION 'Instructor fuera de su ficha' USING ERRCODE='42501';
 END IF;
 IF p_tipo IS NULL OR p_tipo NOT IN ('CONSUMO','PRESTAMO') THEN RAISE EXCEPTION 'Tipo de solicitud invalido'; END IF;
 IF p_detalles IS NULL OR jsonb_typeof(p_detalles) <> 'array' THEN RAISE EXCEPTION 'Detalles invalidos'; END IF;
 IF jsonb_array_length(p_detalles)=0 THEN RAISE EXCEPTION 'Solicitud sin detalles'; END IF;
 INSERT INTO solicitudes(solicitante_id,ficha_id,ubicacion_id,tipo,finalidad,estado_aval) VALUES(p_solicitante,p_ficha,p_ubicacion,p_tipo,p_finalidad,CASE WHEN v_rol='APRENDIZ' THEN 'PENDIENTE' ELSE 'NO_REQUERIDO' END) RETURNING id INTO v_id;
 FOR d IN SELECT * FROM jsonb_to_recordset(p_detalles) AS x(elemento_id BIGINT,cantidad NUMERIC) LOOP
  IF d.cantidad IS NULL OR d.cantidad<=0 OR d.cantidad = 'NaN'::numeric OR d.cantidad<>round(d.cantidad,2) THEN RAISE EXCEPTION 'Cantidad invalida'; END IF;
  IF p_tipo='CONSUMO' THEN
   PERFORM validar_elemento(d.elemento_id,'CONSUMIBLE');
   SELECT cantidad INTO v_saldo FROM existencias WHERE elemento_id=d.elemento_id AND ubicacion_id=p_ubicacion;
  ELSE
   PERFORM validar_elemento(d.elemento_id,'RETORNABLE');
   IF d.cantidad<>trunc(d.cantidad) THEN RAISE EXCEPTION 'Los equipos se solicitan por unidades enteras'; END IF;
   SELECT count(*) INTO v_saldo FROM unidades_elemento WHERE elemento_id=d.elemento_id AND ubicacion_id=p_ubicacion AND estado='DISPONIBLE';
  END IF;
  IF coalesce(v_saldo,0)<d.cantidad THEN RAISE EXCEPTION 'Existencias insuficientes para elemento %',d.elemento_id; END IF;
  INSERT INTO detalle_solicitudes(solicitud_id,elemento_id,cantidad) VALUES(v_id,d.elemento_id,d.cantidad);
 END LOOP;
 INSERT INTO auditoria(usuario_id,accion,tabla,registro_id) VALUES(p_solicitante,'CREAR','solicitudes',v_id);
 RETURN v_id;
END; $$;

CREATE OR REPLACE FUNCTION responder_solicitud(p_solicitud BIGINT,p_autorizador BIGINT,p_aprobar BOOLEAN,p_observaciones TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
 PERFORM validar_usuario(p_autorizador,ARRAY['ADMINISTRADOR','AUTORIZADOR']);
 IF p_aprobar IS NULL THEN RAISE EXCEPTION 'Decision requerida'; END IF;
 UPDATE solicitudes SET estado=CASE WHEN p_aprobar THEN 'AUTORIZADA' ELSE 'RECHAZADA' END,
  autorizador_id=p_autorizador,fecha_respuesta=now(),observaciones=p_observaciones
 WHERE id=p_solicitud AND estado='PENDIENTE' AND estado_aval IN ('APROBADO','NO_REQUERIDO');
 IF NOT FOUND THEN RAISE EXCEPTION 'Solicitud inexistente, ya respondida o sin aval aprobado'; END IF;
 INSERT INTO auditoria(usuario_id,accion,tabla,registro_id) VALUES(p_autorizador,CASE WHEN p_aprobar THEN 'AUTORIZAR' ELSE 'RECHAZAR' END,'solicitudes',p_solicitud);
END; $$;

CREATE OR REPLACE FUNCTION entregar_consumo(p_solicitud BIGINT,p_entregador BIGINT) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE s solicitudes%ROWTYPE; d detalle_solicitudes%ROWTYPE;
BEGIN
 PERFORM validar_usuario(p_entregador,ARRAY['ADMINISTRADOR','ACOPIO']);
 SELECT * INTO s FROM solicitudes WHERE id=p_solicitud FOR UPDATE;
 IF NOT FOUND OR s.estado<>'AUTORIZADA' OR s.estado_aval NOT IN ('APROBADO','NO_REQUERIDO') OR (s.estado_aval<>'APROBADO' AND EXISTS(SELECT 1 FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE u.id=s.solicitante_id AND r.nombre='APRENDIZ')) OR s.tipo<>'CONSUMO' THEN RAISE EXCEPTION 'Solicitud de consumo no autorizada'; END IF;
 PERFORM validar_usuario(s.solicitante_id);
 PERFORM validar_ubicacion(s.ubicacion_id);
 IF NOT EXISTS(SELECT 1 FROM detalle_solicitudes WHERE solicitud_id=s.id) THEN RAISE EXCEPTION 'Solicitud sin detalles'; END IF;
 FOR d IN SELECT * FROM detalle_solicitudes WHERE solicitud_id=s.id ORDER BY elemento_id LOOP
  PERFORM validar_elemento(d.elemento_id,'CONSUMIBLE');
  UPDATE existencias SET cantidad=cantidad-d.cantidad,fecha_actualizacion=now()
  WHERE elemento_id=d.elemento_id AND ubicacion_id=s.ubicacion_id AND cantidad>=d.cantidad;
  IF NOT FOUND THEN RAISE EXCEPTION 'Saldo insuficiente para elemento %',d.elemento_id; END IF;
  INSERT INTO movimientos(elemento_id,tipo_movimiento,cantidad,ubicacion_origen_id,responsable_id,autorizador_id,custodio_id,solicitud_id,observaciones)
  VALUES(d.elemento_id,'CONSUMO',d.cantidad,s.ubicacion_id,p_entregador,s.autorizador_id,s.solicitante_id,s.id,s.finalidad);
 END LOOP;
 UPDATE solicitudes SET estado='ENTREGADA' WHERE id=s.id;
END; $$;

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
-- Cuentas y asignaciones ficticias. No asignar fichas reales automaticamente.
INSERT INTO usuarios(nombre,tipo_documento,numero_documento,correo,contrasena_hash,rol_id)
SELECT 'Aprendiz Demo','CC','1000000005','aprendiz@inventra.test',crypt('Inventra2026!',gen_salt('bf',12)),id FROM roles WHERE nombre='APRENDIZ';
DO $$
DECLARE a BIGINT; i BIGINT; l BIGINT; f BIGINT;
BEGIN
 SELECT id INTO STRICT a FROM usuarios WHERE correo='admin@inventra.test';
 SELECT id INTO STRICT i FROM usuarios WHERE correo='instructor@inventra.test';
 SELECT id INTO STRICT l FROM usuarios WHERE correo='aprendiz@inventra.test';
 SELECT id INTO STRICT f FROM fichas WHERE numero_ficha='DEMO-001';
 PERFORM asignar_usuario_ficha(a,i,f);
 PERFORM asignar_usuario_ficha(a,l,f);
END; $$;
COMMIT;
