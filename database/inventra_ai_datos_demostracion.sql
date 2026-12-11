-- Ejecutar en Query Tool sobre una base de demostración con el esquema de cinco roles instalado.
-- Las cuentas iniciales de los cinco roles deben existir y estar activas.
BEGIN;

DO $$
DECLARE
    admin_id bigint;
    acopio_id bigint;
    autorizador_id bigint;
    instructor_id bigint;
    aprendiz_id bigint;
    aprendiz_extra_id bigint;
    ficha_redes bigint;
    ficha_soporte bigint;
    almacen bigint;
    laboratorio bigint;
    categoria_material bigint;
    categoria_equipo bigint;
    cable bigint;
    conectores bigint;
    baterias bigint;
    portatil bigint;
    multimetro bigint;
    kit bigint;
    unidades_portatil bigint[];
    unidad_kit bigint;
    solicitud_id bigint;
    prestamo_demo bigint;
    detalle_id bigint;
    n integer;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('inventra:datos-demostracion:v1'));
    IF EXISTS (SELECT 1 FROM fichas WHERE numero_ficha = 'DEMO-AMP-REDES') THEN
        RAISE NOTICE 'Ya existe la ficha DEMO-AMP-REDES. Se omitió la carga de demostración.';
        RETURN;
    END IF;

    SELECT id INTO STRICT admin_id FROM usuarios WHERE correo = 'admin@inventra.test' AND activo;
    SELECT id INTO STRICT acopio_id FROM usuarios WHERE correo = 'acopio@inventra.test' AND activo;
    SELECT id INTO STRICT autorizador_id FROM usuarios WHERE correo = 'autorizador@inventra.test' AND activo;
    SELECT id INTO STRICT instructor_id FROM usuarios WHERE correo = 'instructor@inventra.test' AND activo;
    SELECT id INTO STRICT aprendiz_id FROM usuarios WHERE correo = 'aprendiz@inventra.test' AND activo;

    INSERT INTO fichas(numero_ficha, programa)
    VALUES ('DEMO-AMP-REDES', 'Instalación y mantenimiento de redes') RETURNING id INTO ficha_redes;
    INSERT INTO fichas(numero_ficha, programa)
    VALUES ('DEMO-AMP-SOPORTE', 'Soporte de equipos informáticos') RETURNING id INTO ficha_soporte;
    INSERT INTO usuarios(nombre, tipo_documento, numero_documento, correo, contrasena_hash, rol_id)
    VALUES ('Aprendiz Redes Demo', 'CC', 'DEMO-AMP-01', 'aprendiz.redes@inventra.test',
            crypt(encode(gen_random_bytes(24), 'hex'), gen_salt('bf', 12)),
            (SELECT id FROM roles WHERE nombre = 'APRENDIZ'))
    RETURNING id INTO aprendiz_extra_id;
    PERFORM asignar_usuario_ficha(admin_id, instructor_id, ficha_redes);
    PERFORM asignar_usuario_ficha(admin_id, instructor_id, ficha_soporte);
    PERFORM asignar_usuario_ficha(admin_id, aprendiz_id, ficha_redes);
    PERFORM asignar_usuario_ficha(admin_id, aprendiz_extra_id, ficha_soporte);

    INSERT INTO categorias(nombre) VALUES ('Demo ampliada - Materiales') RETURNING id INTO categoria_material;
    INSERT INTO categorias(nombre) VALUES ('Demo ampliada - Equipos') RETURNING id INTO categoria_equipo;
    INSERT INTO ubicaciones(nombre) VALUES ('Demo ampliada - Bodega') RETURNING id INTO almacen;
    INSERT INTO ubicaciones(nombre) VALUES ('Demo ampliada - Laboratorio') RETURNING id INTO laboratorio;

    INSERT INTO elementos(codigo, nombre, categoria_id, tipo, unidad_medida, stock_minimo)
    VALUES
        ('AMP-M01', 'Cable de red Cat 6', categoria_material, 'CONSUMIBLE', 'metro', 25),
        ('AMP-M02', 'Conector RJ45 blindado', categoria_material, 'CONSUMIBLE', 'unidad', 30),
        ('AMP-M03', 'Batería de 9 V', categoria_material, 'CONSUMIBLE', 'unidad', 10),
        ('AMP-E01', 'Portátil de soporte', categoria_equipo, 'RETORNABLE', 'unidad', 0),
        ('AMP-E02', 'Multímetro de banco', categoria_equipo, 'RETORNABLE', 'unidad', 0),
        ('AMP-E03', 'Kit de diagnóstico de red', categoria_equipo, 'RETORNABLE', 'unidad', 0);
    SELECT id INTO STRICT cable FROM elementos WHERE codigo = 'AMP-M01';
    SELECT id INTO STRICT conectores FROM elementos WHERE codigo = 'AMP-M02';
    SELECT id INTO STRICT baterias FROM elementos WHERE codigo = 'AMP-M03';
    SELECT id INTO STRICT portatil FROM elementos WHERE codigo = 'AMP-E01';
    SELECT id INTO STRICT multimetro FROM elementos WHERE codigo = 'AMP-E02';
    SELECT id INTO STRICT kit FROM elementos WHERE codigo = 'AMP-E03';

    PERFORM registrar_ingreso_consumible(cable, almacen, 120, acopio_id, 'Carga demo ampliada');
    PERFORM registrar_ingreso_consumible(conectores, almacen, 100, acopio_id, 'Carga demo ampliada');
    PERFORM registrar_ingreso_consumible(baterias, almacen, 6, acopio_id, 'Carga demo ampliada');
    FOR n IN 1..4 LOOP
        unidades_portatil := array_append(unidades_portatil,
            registrar_ingreso_unidad(portatil, format('AMP-PORT-%s', n), NULL, almacen, acopio_id, 'Carga demo ampliada'));
    END LOOP;
    FOR n IN 1..2 LOOP
        PERFORM registrar_ingreso_unidad(multimetro, format('AMP-MULT-%s', n), NULL, laboratorio, acopio_id, 'Carga demo ampliada');
    END LOOP;
    unidad_kit := registrar_ingreso_unidad(kit, 'AMP-KIT-1', NULL, almacen, acopio_id, 'Carga demo ampliada');
    PERFORM registrar_ingreso_unidad(kit, 'AMP-KIT-2', NULL, almacen, acopio_id, 'Carga demo ampliada');

    -- Bandejas de instructor, autorizador y acopio.
    PERFORM crear_solicitud(aprendiz_id, ficha_redes, almacen, 'CONSUMO', 'Demo ampliada: pendiente de aval',
        jsonb_build_array(jsonb_build_object('elemento_id', cable, 'cantidad', 10)));
    PERFORM crear_solicitud(instructor_id, ficha_soporte, almacen, 'CONSUMO', 'Demo ampliada: pendiente de autorización',
        jsonb_build_array(jsonb_build_object('elemento_id', conectores, 'cantidad', 15)));
    solicitud_id := crear_solicitud(instructor_id, ficha_soporte, almacen, 'PRESTAMO', 'Demo ampliada: préstamo listo para entregar',
        jsonb_build_array(jsonb_build_object('elemento_id', kit, 'cantidad', 1)));
    PERFORM responder_solicitud(solicitud_id, autorizador_id, TRUE);

    -- Consumo entregado para el reporte CSV.
    solicitud_id := crear_solicitud(aprendiz_id, ficha_redes, almacen, 'CONSUMO', 'Demo ampliada: instalación de un punto de red',
        jsonb_build_array(jsonb_build_object('elemento_id', cable, 'cantidad', 12),
                          jsonb_build_object('elemento_id', conectores, 'cantidad', 8)));
    PERFORM avalar_solicitud(solicitud_id, instructor_id, TRUE);
    PERFORM responder_solicitud(solicitud_id, autorizador_id, TRUE);
    PERFORM entregar_consumo(solicitud_id, acopio_id);

    solicitud_id := crear_solicitud(aprendiz_extra_id, ficha_soporte, almacen, 'PRESTAMO', 'Demo ampliada: práctica reprogramada',
        jsonb_build_array(jsonb_build_object('elemento_id', kit, 'cantidad', 1)));
    PERFORM cancelar_solicitud(solicitud_id, aprendiz_extra_id);

    -- Préstamo vigente del aprendiz, con alerta personal en el intervalo de tres días.
    solicitud_id := crear_solicitud(aprendiz_id, ficha_redes, almacen, 'PRESTAMO', 'Demo ampliada: diagnóstico en laboratorio',
        jsonb_build_array(jsonb_build_object('elemento_id', portatil, 'cantidad', 1)));
    PERFORM avalar_solicitud(solicitud_id, instructor_id, TRUE);
    PERFORM responder_solicitud(solicitud_id, autorizador_id, TRUE);
    PERFORM registrar_prestamo(aprendiz_id, acopio_id, autorizador_id, laboratorio,
        now() + interval '2 days', ARRAY[unidades_portatil[1]], solicitud_id);

    -- Devolución con daño e incidencia, visibles en inventario y Acopio.
    solicitud_id := crear_solicitud(instructor_id, ficha_soporte, almacen, 'PRESTAMO', 'Demo ampliada: revisión de un portátil',
        jsonb_build_array(jsonb_build_object('elemento_id', portatil, 'cantidad', 1)));
    PERFORM responder_solicitud(solicitud_id, autorizador_id, TRUE);
    prestamo_demo := registrar_prestamo(instructor_id, acopio_id, autorizador_id, laboratorio,
        now() + interval '5 days', ARRAY[unidades_portatil[2]], solicitud_id);
    SELECT id INTO STRICT detalle_id FROM detalle_prestamos WHERE prestamo_id = prestamo_demo;
    PERFORM registrar_devolucion(detalle_id, acopio_id, almacen, 'DANADO', 'Demo ampliada: daño en la carcasa');

    -- Traslados con responsable, custodio y autorizador.
    PERFORM trasladar_consumible(cable, almacen, laboratorio, 20, acopio_id, autorizador_id, instructor_id);
    PERFORM trasladar_unidad(unidad_kit, laboratorio, acopio_id, autorizador_id, instructor_id);

    RAISE NOTICE 'Carga de demostración completada para DEMO-AMP-REDES y DEMO-AMP-SOPORTE.';
END;
$$;

COMMIT;
