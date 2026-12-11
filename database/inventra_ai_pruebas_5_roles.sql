-- Ejecutar despues de instalar la version de cinco roles.
-- Conserva los datos: ROLLBACK al final; las secuencias pueden avanzar.
BEGIN;
DO $$
DECLARE
 a BIGINT; i BIGINT; l BIGINT; z BIGINT; c BIGINT; f BIGINT; f2 BIGINT;
 o BIGINT; d BIGINT; e BIGINT; m BIGINT; u BIGINT; s BIGINT; p BIGINT; dt BIGINT;
 saldo NUMERIC; bloqueado BOOLEAN; datos JSONB;
BEGIN
 SELECT id INTO STRICT a FROM usuarios WHERE correo='admin@inventra.test';
 SELECT id INTO STRICT i FROM usuarios WHERE correo='instructor@inventra.test';
 SELECT id INTO STRICT l FROM usuarios WHERE correo='aprendiz@inventra.test';
 SELECT id INTO STRICT z FROM usuarios WHERE correo='autorizador@inventra.test';
 SELECT id INTO STRICT c FROM usuarios WHERE correo='acopio@inventra.test';
 SELECT id INTO STRICT f FROM fichas WHERE numero_ficha='DEMO-001';
 SELECT id INTO STRICT f2 FROM fichas WHERE numero_ficha='DEMO-002';
 SELECT id INTO STRICT o FROM ubicaciones WHERE nombre='Centro de Acopio';
 SELECT id INTO STRICT d FROM ubicaciones WHERE nombre='Ambiente 608';
 SELECT id INTO STRICT e FROM elementos WHERE codigo='EQ-001';
 SELECT id INTO STRICT m FROM elementos WHERE codigo='MT-001';
 IF (SELECT count(*) FROM roles WHERE nombre IN ('ADMINISTRADOR','ACOPIO','AUTORIZADOR','INSTRUCTOR','APRENDIZ'))<>5 THEN RAISE EXCEPTION 'Faltan roles'; END IF;
 -- PC-13: un estado repetido falla y un cambio de estado conserva la misma asignación.
 bloqueado:=FALSE;
 BEGIN PERFORM asignar_usuario_ficha(a,l,f); EXCEPTION WHEN raise_exception THEN bloqueado:=TRUE; END;
 IF NOT bloqueado THEN RAISE EXCEPTION 'Fallo: asignacion de aprendiz duplicada'; END IF;
 bloqueado:=FALSE;
 BEGIN PERFORM asignar_usuario_ficha(a,i,f); EXCEPTION WHEN raise_exception THEN bloqueado:=TRUE; END;
 IF NOT bloqueado THEN RAISE EXCEPTION 'Fallo: asignacion de instructor duplicada'; END IF;
 PERFORM asignar_usuario_ficha(a,l,f,FALSE);
 IF EXISTS (SELECT 1 FROM aprendices_fichas WHERE aprendiz_id=l AND ficha_id=f AND activo) THEN
  RAISE EXCEPTION 'Fallo: desactivacion de la asignacion';
 END IF;
 PERFORM asignar_usuario_ficha(a,l,f,TRUE);
 IF (SELECT count(*) FROM aprendices_fichas WHERE aprendiz_id=l AND ficha_id=f AND activo)<>1 THEN
  RAISE EXCEPTION 'Fallo: reactivacion de la misma asignacion';
 END IF;
 RAISE NOTICE 'OK: asignaciones duplicadas y cambios de estado';
 datos:=jsonb_build_array(jsonb_build_object('elemento_id',e,'cantidad',1));
 u:=registrar_ingreso_unidad(e,'TEST-5ROLES-001',NULL,o,c,'Prueba cinco roles');
 -- Una solicitud de aprendiz fuera de su ficha debe rechazarse.
 bloqueado:=FALSE;
 BEGIN PERFORM crear_solicitud(l,f2,o,'PRESTAMO','Fuera de ficha',datos); EXCEPTION WHEN insufficient_privilege THEN bloqueado:=TRUE; END;
 IF NOT bloqueado THEN RAISE EXCEPTION 'Fallo: aprendiz fuera de ficha'; END IF;
 RAISE NOTICE 'OK: ficha del aprendiz';
 s:=crear_solicitud(l,f,o,'PRESTAMO','Prueba aval',datos);
 IF NOT EXISTS(SELECT 1 FROM solicitudes WHERE id=s AND estado='PENDIENTE' AND estado_aval='PENDIENTE') THEN RAISE EXCEPTION 'Fallo: estado inicial'; END IF;
 bloqueado:=FALSE;
 BEGIN PERFORM responder_solicitud(s,z,TRUE); EXCEPTION WHEN raise_exception THEN bloqueado:=TRUE; END;
 IF NOT bloqueado THEN RAISE EXCEPTION 'Fallo: autorizacion sin aval'; END IF;
 bloqueado:=FALSE;
 BEGIN PERFORM avalar_solicitud(s,l,TRUE); EXCEPTION WHEN insufficient_privilege THEN bloqueado:=TRUE; END;
 IF NOT bloqueado THEN RAISE EXCEPTION 'Fallo: aprendiz autoavala'; END IF;
 bloqueado:=FALSE;
 BEGIN PERFORM registrar_prestamo(l,c,z,d,now()+interval '1 day',ARRAY[u]); EXCEPTION WHEN insufficient_privilege THEN bloqueado:=TRUE; END;
 IF NOT bloqueado THEN RAISE EXCEPTION 'Fallo: prestamo directo al aprendiz'; END IF;
 RAISE NOTICE 'OK: no se permite saltar el aval';
 -- Instructor fuera de ficha: desactivar temporalmente la asignacion de prueba.
 PERFORM asignar_usuario_ficha(a,i,f,FALSE);
 bloqueado:=FALSE;
 BEGIN PERFORM avalar_solicitud(s,i,TRUE); EXCEPTION WHEN insufficient_privilege THEN bloqueado:=TRUE; END;
 IF NOT bloqueado THEN RAISE EXCEPTION 'Fallo: instructor fuera de ficha'; END IF;
 PERFORM asignar_usuario_ficha(a,i,f,TRUE);
 PERFORM avalar_solicitud(s,i,TRUE,'Actividad academica');
 IF NOT EXISTS(SELECT 1 FROM solicitudes WHERE id=s AND estado='PENDIENTE' AND estado_aval='APROBADO' AND instructor_aval_id=i AND fecha_aval IS NOT NULL) THEN RAISE EXCEPTION 'Fallo: registro de aval'; END IF;
 bloqueado:=FALSE;
 BEGIN PERFORM responder_solicitud(s,i,TRUE); EXCEPTION WHEN insufficient_privilege THEN bloqueado:=TRUE; END;
 IF NOT bloqueado THEN RAISE EXCEPTION 'Fallo: instructor autoriza'; END IF;
 PERFORM responder_solicitud(s,z,TRUE);
 p:=registrar_prestamo(l,c,z,d,now()+interval '1 day',ARRAY[u],s);
 IF NOT EXISTS(SELECT 1 FROM unidades_elemento WHERE id=u AND estado='PRESTADO' AND custodio_id=l) THEN RAISE EXCEPTION 'Fallo: custodia aprendiz'; END IF;
 SELECT id INTO STRICT dt FROM detalle_prestamos WHERE prestamo_id=p;
 bloqueado:=FALSE;
 BEGIN PERFORM registrar_devolucion(dt,l,o,'DISPONIBLE'); EXCEPTION WHEN insufficient_privilege THEN bloqueado:=TRUE; END;
 IF NOT bloqueado THEN RAISE EXCEPTION 'Fallo: aprendiz confirma devolucion'; END IF;
 PERFORM registrar_devolucion(dt,c,o,'DISPONIBLE');
 IF NOT EXISTS(SELECT 1 FROM prestamos WHERE id=p AND estado='CERRADO') THEN RAISE EXCEPTION 'Fallo: cierre'; END IF;
 RAISE NOTICE 'OK: aval, autorizacion, entrega y devolucion';
 -- Rechazo academico sin autorizador institucional.
 s:=crear_solicitud(l,f,o,'PRESTAMO','Rechazo academico',datos);
 PERFORM avalar_solicitud(s,i,FALSE,'No corresponde a la actividad');
 IF NOT EXISTS(SELECT 1 FROM solicitudes WHERE id=s AND estado='RECHAZADA' AND estado_aval='RECHAZADO' AND autorizador_id IS NULL) THEN RAISE EXCEPTION 'Fallo: rechazo academico'; END IF;
 RAISE NOTICE 'OK: rechazo academico independiente';
 -- Consumo de aprendiz: no descuenta hasta entrega.
 SELECT cantidad INTO STRICT saldo FROM existencias WHERE elemento_id=m AND ubicacion_id=o;
 s:=crear_solicitud(l,f,o,'CONSUMO','Consumo aprendiz',jsonb_build_array(jsonb_build_object('elemento_id',m,'cantidad',2)));
 PERFORM avalar_solicitud(s,i,TRUE);
 PERFORM responder_solicitud(s,z,TRUE);
 IF (SELECT cantidad FROM existencias WHERE elemento_id=m AND ubicacion_id=o)<>saldo THEN RAISE EXCEPTION 'Fallo: descuento prematuro'; END IF;
 PERFORM entregar_consumo(s,c);
 IF (SELECT cantidad FROM existencias WHERE elemento_id=m AND ubicacion_id=o)<>saldo-2 THEN RAISE EXCEPTION 'Fallo: descuento'; END IF;
 RAISE NOTICE 'OK: consumo de aprendiz';
 -- Instructor: solicita sin aval; aprendiz no cancela solicitud ajena.
 s:=crear_solicitud(i,f,o,'PRESTAMO','Instructor',datos);
 IF NOT EXISTS(SELECT 1 FROM solicitudes WHERE id=s AND estado_aval='NO_REQUERIDO') THEN RAISE EXCEPTION 'Fallo: instructor requiere aval'; END IF;
 bloqueado:=FALSE;
 BEGIN PERFORM cancelar_solicitud(s,l); EXCEPTION WHEN raise_exception THEN bloqueado:=TRUE; END;
 IF NOT bloqueado THEN RAISE EXCEPTION 'Fallo: cancelacion ajena'; END IF;
 PERFORM cancelar_solicitud(s,i);
 IF NOT EXISTS(SELECT 1 FROM solicitudes WHERE id=s AND estado='CANCELADA') THEN RAISE EXCEPTION 'Fallo: cancelacion'; END IF;
 RAISE NOTICE 'OK: instructor sin aval y cancelacion propia';
 RAISE NOTICE 'TODAS LAS COMPROBACIONES DE CINCO ROLES FINALIZARON';
END; $$;
ROLLBACK;
