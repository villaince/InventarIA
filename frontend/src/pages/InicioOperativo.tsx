import { Link } from 'react-router-dom';
import Aviso from '../components/Aviso';
import { columnas, fecha, Resultados } from '../components/Operaciones';
import { useAuth } from '../context/AuthContext';
import { useDatos } from '../hooks/useDatos';
import { NOMBRE_ROL, RUTA_POR_ROL } from '../types/roles';
import type { Rol } from '../types/roles';
import './inicio.css';

type Indicadores = Record<string, number>;
type Indicador = [clave: string, texto: string, ruta?: string];
type Tarea = [ruta: string, titulo: string, detalle: string];
type Serie = { texto: string; valor: number; color: string };

const indicadoresPersonales: Indicador[] = [
  ['solicitudes_pendientes', 'Solicitudes pendientes', 'solicitudes'],
  ['prestamos_pendientes', 'Préstamos abiertos', 'prestamos'],
  ['prestamos_propios_proximos', 'Mis alertas de devolución', 'prestamos'],
];

const indicadores: Record<Rol, Indicador[]> = {
  ADMINISTRADOR: [
    ['referencias_activas', 'Referencias activas', 'inventario'],
    ['solicitudes_pendientes', 'Solicitudes pendientes'],
    ['prestamos_pendientes', 'Préstamos abiertos'],
    ['incidencias_abiertas', 'Incidencias abiertas'],
  ],
  ACOPIO: [
    ['referencias_activas', 'Referencias activas', 'inventario'],
    ['prestamos_pendientes', 'Préstamos abiertos', 'prestamos'],
    ['prestamos_vencidos', 'Préstamos vencidos', 'prestamos'],
    ['incidencias_abiertas', 'Incidencias abiertas', 'incidencias'],
  ],
  AUTORIZADOR: [
    ['referencias_activas', 'Referencias activas', 'inventario'],
    ['solicitudes_pendientes', 'Solicitudes pendientes en total', 'solicitudes'],
    ['prestamos_vencidos', 'Préstamos vencidos'],
  ],
  INSTRUCTOR: [
    ['solicitudes_pendientes', 'Solicitudes pendientes', 'solicitudes-fichas'],
    ['prestamos_pendientes', 'Préstamos abiertos', 'prestamos-fichas'],
    indicadoresPersonales[2],
  ],
  APRENDIZ: indicadoresPersonales,
};

const tareas: Record<Rol, Tarea[]> = {
  ADMINISTRADOR: [
    ['inventario', 'Administrar inventario', 'Consulta existencias, registra ingresos y edita referencias.'],
    ['fichas', 'Gestionar fichas', 'Asigna instructores y aprendices a sus grupos de formación.'],
    ['reportes', 'Descargar consumos', 'Exporta un CSV por fecha y ubicación.'],
  ],
  ACOPIO: [
    ['entregas', 'Atender entregas', 'Confirma una salida o selecciona los equipos para un préstamo autorizado.'],
    ['prestamos', 'Registrar devoluciones', 'Indica el estado físico de cada unidad recibida.'],
    ['incidencias', 'Revisar incidencias', 'Consulta los reportes de daño y pérdida.'],
  ],
  AUTORIZADOR: [
    ['solicitudes', 'Revisar solicitudes', 'Decide sobre las solicitudes habilitadas.'],
    ['traslados', 'Autorizar traslados', 'Registra el destino y el custodio antes de que Acopio ejecute el traslado.'],
    ['historial-solicitudes', 'Consultar decisiones', 'Revisa las solicitudes respondidas y entregadas.'],
  ],
  INSTRUCTOR: [
    ['avales', 'Revisar avales', 'Consulta las solicitudes pendientes de los aprendices de tus fichas.'],
    ['solicitudes-fichas', 'Seguir mis fichas', 'Consulta el avance de las solicitudes de tus grupos.'],
    ['nueva-solicitud', 'Solicitar para una práctica', 'Elige la ficha, la ubicación y los recursos que necesitas.'],
  ],
  APRENDIZ: [
    ['nueva-solicitud', 'Solicitar recursos', 'Elige los materiales o equipos. Tu instructor revisará la solicitud.'],
    ['solicitudes', 'Seguir mis solicitudes', 'Consulta el aval, la autorización y la entrega.'],
    ['prestamos', 'Revisar mis préstamos', 'Consulta fechas de devolución y reporta daños.'],
  ],
};

const unidades = [
  ['unidades_disponibles', 'Disponibles', '#55e0bd'],
  ['unidades_prestadas', 'Prestadas', '#8caaff'],
  ['unidades_danadas', 'Dañadas', '#ffc687'],
  ['unidades_perdidas', 'Perdidas', '#f095a9'],
] as const;

const estados = [
  ['PENDIENTE', 'Pendientes', '#ffc687'],
  ['AUTORIZADA', 'Autorizadas', '#8caaff'],
  ['ENTREGADA', 'Entregadas', '#55e0bd'],
  ['RECHAZADA', 'Rechazadas', '#f095a9'],
  ['CANCELADA', 'Canceladas', '#94a3b8'],
] as const;
const formato = new Intl.NumberFormat('es-CO');

function DistribucionUnidades({ datos }: { datos: Indicadores }) {
  const serie: Serie[] = unidades.map(([clave, texto, color]) => ({ texto, color, valor: datos[clave] }));
  const total = datos.total_unidades_retornables;
  const otras = total - serie.reduce((suma, entrada) => suma + entrada.valor, 0);
  if (otras > 0) serie.push({ texto: 'Dadas de baja', color: '#94a3b8', valor: otras });

  let acumulado = 0;
  const segmentos = total > 0 ? serie.filter(item => item.valor > 0).map(item => {
    const inicio = acumulado;
    acumulado += item.valor;
    return item.color + ' ' + inicio / total * 100 + '% ' + acumulado / total * 100 + '%';
  }) : [];
  const fondo = segmentos.length ? 'conic-gradient(' + segmentos.join(', ') + ')' : 'var(--borde)';
  return <section className="pn-caja inicio-grafica" aria-labelledby="titulo-unidades">
    <h2 id="titulo-unidades">Estado de los equipos</h2>
    <p className="pn-sub">Unidades retornables por estado</p>
    <div className="inicio-distribucion">
      <div className="inicio-anillo" style={{ background: fondo }}>
        <div className="inicio-anillo-centro"><strong>{formato.format(total)}</strong><span>unidades</span></div>
      </div>
      <ul className="inicio-leyenda">
        {serie.map(item => <li key={item.texto}>
          <i aria-hidden="true" style={{ background: item.color }} />
          <span>{item.texto}</span><strong>{formato.format(item.valor)}</strong>
        </li>)}
      </ul>
    </div>
    {total === 0 && <p className="pn-nota inicio-vacio">Todavía no hay equipos registrados.</p>}
  </section>;
}

function SolicitudesPorEstado({ serie, cargando, error, tieneDatos }: {
  serie: Serie[]; cargando: boolean; error: string; tieneDatos: boolean;
}) {
  const maximo = Math.max(1, ...serie.map(item => item.valor));
  return <section className="pn-caja inicio-grafica" aria-labelledby="titulo-solicitudes">
    <h2 id="titulo-solicitudes">Solicitudes por estado</h2>
    <p className="pn-sub">Solicitudes a las que tienes acceso</p>
    <Aviso tipo="error" texto={error} />
    {cargando && <p role="status" className="pn-vacio">Cargando solicitudes…</p>}
    {tieneDatos && <ul className="inicio-barras">
      {serie.map(item => <li key={item.texto}>
        <div><span>{item.texto}</span><strong>{formato.format(item.valor)}</strong></div>
        <span className="inicio-pista" aria-hidden="true">
          <i style={{ width: item.valor / maximo * 100 + '%', background: item.color }} />
        </span>
      </li>)}
    </ul>}
    {tieneDatos && serie.every(item => item.valor === 0) &&
      <p className="pn-nota inicio-vacio">Todavía no hay solicitudes registradas.</p>}
  </section>;
}

export default function InicioOperativo({ rol }: { rol: Rol }) {
  const { sesion } = useAuth();
  const personal = rol === 'INSTRUCTOR' || rol === 'APRENDIZ';
  const resumen = useDatos<Indicadores>('/dashboard');
  const solicitudes = useDatos<{ estado: string }[]>(personal ? '/solicitudes' : null);
  const vencidos = useDatos<unknown[]>(rol === 'ADMINISTRADOR' ? '/prestamos/vencidos' : null);
  const datos = resumen.datos;
  const base = RUTA_POR_ROL[rol];

  function actualizar() {
    void resumen.recargar();
    if (personal) void solicitudes.recargar();
    if (rol === 'ADMINISTRADOR') void vencidos.recargar();
  }

  return <div className="inicio-panel">
    <header className="inicio-cabecera">
      <div>
        <p className="inicio-rol">{NOMBRE_ROL[rol]}</p>
        <h1>Resumen</h1>
        <p className="pn-sub">Hola, {sesion?.usuario.nombre}.</p>
      </div>
      <button type="button" className="pn-sec" onClick={actualizar} disabled={resumen.cargando}>Actualizar</button>
    </header>

    <Aviso tipo="error" texto={resumen.error} />
    {resumen.cargando && <p role="status" className="inicio-carga pn-vacio">Cargando indicadores…</p>}
    {datos && <dl className="pn-metricas inicio-metricas">
      {indicadores[rol].map(([clave, texto, ruta], index) => <div key={clave} className={'pn-metrica inicio-metrica inicio-tono-' + index}>
        <dt><small>{texto}</small></dt>
        <dd><strong>{formato.format(datos[clave])}</strong>
          {ruta && <Link to={base + '/' + ruta} aria-label={'Consultar ' + texto.toLowerCase()}>→</Link>}
        </dd>
      </div>)}
    </dl>}

    <div className="inicio-columnas">
      {personal ? <SolicitudesPorEstado
        serie={estados.map(([estado, texto, color]) => ({
          texto, color, valor: solicitudes.datos?.filter(solicitud => solicitud.estado === estado).length ?? 0,
        }))}
        cargando={solicitudes.cargando} error={solicitudes.error} tieneDatos={solicitudes.datos !== null}
      /> : datos && <DistribucionUnidades datos={datos} />}

      <section className="pn-caja inicio-guia" aria-labelledby="titulo-tareas">
        <h2 id="titulo-tareas">Accesos rápidos</h2>
        <div className="inicio-tareas">
          {tareas[rol].map(([ruta, titulo, detalle]) => <Link key={ruta} to={base + '/' + ruta}>
            <div><strong>{titulo}</strong><small>{detalle}</small></div><span aria-hidden="true">→</span>
          </Link>)}
        </div>
        <Link className="inicio-ayuda" to={base + '/asistente'}>Consultar al asistente IA <span aria-hidden="true">↗</span></Link>
      </section>
    </div>

    {rol === 'ADMINISTRADOR' && <section className="pn-caja">
      <div className="inicio-tabla-titulo"><h2>Préstamos vencidos</h2>
        {datos && <span className="pn-tag pn-estado">{formato.format(datos.prestamos_vencidos)}</span>}
      </div>
      <Resultados consulta={vencidos} columnas={[
        ...columnas(['Préstamo', 'prestamo_id'], ['Responsable', 'receptor']),
        { titulo: 'Devolución prevista', render: fila => fecha(fila.fecha_prevista_devolucion) },
        ...columnas(['Unidades pendientes', 'unidades_pendientes']),
      ]} />
    </section>}
  </div>;
}
