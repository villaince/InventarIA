-- Actualiza la funcion instalada de cinco roles sin modificar las asignaciones existentes.

CREATE OR REPLACE FUNCTION asignar_usuario_ficha(p_admin BIGINT,p_usuario BIGINT,p_ficha BIGINT,p_activo BOOLEAN DEFAULT TRUE)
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
