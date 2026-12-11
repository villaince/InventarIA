import { useState } from 'react';
import { Accion, Cabecera, columnas, estado, fecha, Resultados, Selector, useUbicaciones } from '../components/Operaciones';
import Aviso from '../components/Aviso';
import Tabla from '../components/Tabla';
import { useAuth } from '../context/AuthContext';
import { useDatos, useEnviar } from '../hooks/useDatos';
import type { Ficha } from './NuevaSolicitud';

type Vista = 'autorizacion' | 'avales' | 'entregas' | 'propias' | 'fichas' | 'historial';
type Solicitud = {
  id: number; solicitante_id: number; solicitante: string; ficha_id: number; numero_ficha: string;
  ubicacion_id: number; tipo: string; estado: string; estado_aval: string; fecha_solicitud: string;
  finalidad: string; observaciones: string | null; observaciones_aval: string | null;
};
type Detalle = { elemento_id: number; nombre: string; cantidad: number };
type Unidad = { id: number; elemento_id: number; codigo_inventario: string; estado: string };

const titulos: Record<Vista, [string, string]> = {
  autorizacion: ['Solicitudes por autorizar', 'Revisa los recursos y la finalidad antes de decidir.'],
  avales: ['Avales pendientes', 'Revisa las solicitudes de aprendices de tus fichas asignadas.'],
  entregas: ['Entregas autorizadas', 'Registra salidas de consumo o entrega equipos en préstamo.'],
  propias: ['Mis solicitudes', 'Consulta el avance del aval, la autorización y la entrega.'],
  fichas: ['Solicitudes por ficha', 'Consulta el estado de las solicitudes de tus fichas asignadas.'],
  historial: ['Historial de solicitudes', 'Consulta las decisiones y entregas registradas.'],
};

export default function Solicitudes({ vista }: { vista: Vista }) {
  const { sesion } = useAuth();
  const usuario = sesion?.usuario.id;
  const consulta = useDatos<Solicitud[]>(vista === 'entregas' ? '/solicitudes?estado=AUTORIZADA' : '/solicitudes');
  const porFicha = vista === 'fichas' || vista === 'avales';
  const fichas = useDatos<Ficha[]>(porFicha ? '/fichas' : null);
  const [ficha, setFicha] = useState('');
  const [seleccion, setSeleccion] = useState<Solicitud | null>(null);
  const [resultado, setResultado] = useState('');
  const filas = (consulta.datos ?? []).filter(s => {
    if (porFicha && (!fichas.datos?.some(f => f.id === s.ficha_id) || (ficha && String(s.ficha_id) !== ficha))) return false;
    if (vista === 'propias') return s.solicitante_id === usuario;
    if (vista === 'avales') return s.estado === 'PENDIENTE' && s.estado_aval === 'PENDIENTE';
    if (vista === 'autorizacion') return s.estado === 'PENDIENTE' && ['APROBADO', 'NO_REQUERIDO'].includes(s.estado_aval);
    if (vista === 'historial') return s.estado !== 'PENDIENTE';
    return true;
  });
  const [titulo, descripcion] = titulos[vista];

  return <>
    <Cabecera titulo={titulo} descripcion={descripcion} />
    <Aviso tipo="ok" texto={resultado} />
    {seleccion &&
      <DetalleSolicitud key={seleccion.id} solicitud={seleccion} vista={vista} cerrar={() => setSeleccion(null)}
        completar={async mensaje => {
          setResultado(mensaje);
          setSeleccion(null);
          await consulta.recargar();
        }} />}
    <section className="pn-caja">
      {porFicha && <div className="pn-filtros"><label>Ficha<select value={ficha} onChange={e => { setFicha(e.target.value); setSeleccion(null); }}>
        <option value="">Todas mis fichas</option>
        {fichas.datos?.map(f => <option key={f.id} value={f.id}>{f.numero_ficha} · {f.programa}</option>)}
      </select></label></div>}
      <Resultados consulta={porFicha && (fichas.cargando || fichas.error) ? fichas : consulta} filas={filas} columnas={[
        ...columnas(['Solicitud', 'id'], ['Solicitante', 'solicitante'], ['Ficha', 'numero_ficha'], ['Tipo', 'tipo']),
        { titulo: 'Estado', render: s => estado(s.estado) },
        { titulo: 'Aval', render: s => estado(s.estado_aval) },
        { titulo: 'Creada', render: s => fecha(s.fecha_solicitud) },
        { titulo: 'Detalle', render: s => <button className="pn-sec pn-peq" aria-label={`Ver solicitud ${s.id}`}
          onClick={() => { setSeleccion(s); setResultado(''); }}>Ver detalle</button> },
      ]} />
    </section>
  </>;
}

function DetalleSolicitud({ solicitud, vista, cerrar, completar }: {
  solicitud: Solicitud; vista: Vista; cerrar: () => void; completar: (mensaje: string) => Promise<void>;
}) {
  const path = '/solicitudes/' + solicitud.id;
  const detalle = useDatos<Solicitud & { detalles: Detalle[] }>(path);
  const enviar = useEnviar();
  const [confirmar, setConfirmar] = useState(false);
  const datos = detalle.datos;
  const entrega = vista === 'entregas' && datos?.estado === 'AUTORIZADA';
  const decision = datos?.estado === 'PENDIENTE' && (
    (vista === 'avales' && datos.estado_aval === 'PENDIENTE') ||
    (vista === 'autorizacion' && ['APROBADO', 'NO_REQUERIDO'].includes(datos.estado_aval))
  );
  return <section className="pn-caja">
    <div className="pn-titulo"><h2>Solicitud #{solicitud.id} · {solicitud.solicitante}</h2>
      <button className="pn-sec pn-peq" onClick={cerrar}>Cerrar detalle</button></div>
    <Aviso tipo="error" texto={detalle.error} />
    {detalle.cargando && <p role="status">Cargando…</p>}
    {!detalle.cargando && !detalle.error && datos && <>
      <p>{estado(datos.estado)} {estado(datos.estado_aval)}</p>
      <p className="pn-texto"><strong>Finalidad</strong> {datos.finalidad}</p>
      {datos.observaciones_aval && <p className="pn-texto"><strong>Observación del aval</strong> {datos.observaciones_aval}</p>}
      {datos.observaciones && <p className="pn-texto"><strong>Observación de autorización</strong> {datos.observaciones}</p>}
      <Tabla filas={datos.detalles} columnas={columnas(['Recurso', 'nombre'], ['Cantidad solicitada', 'cantidad'])} />
      {decision && <Accion exito="" enviar={async (f, boton) => {
        if (!boton) return;
        const aprobar = boton === 'aprobar';
        const observaciones = String(f.get('observaciones')).trim();
        if (!aprobar && !observaciones) throw new Error('Escribe el motivo del rechazo.');
        await enviar(path + (vista === 'avales' ? '/avalar' : '/autorizar'), 'PATCH', { aprobar, observaciones });
        await completar(aprobar ? (vista === 'avales' ? 'Aval registrado.' : 'Solicitud autorizada.') : 'Solicitud rechazada.');
      }}>{() => <>
        <label>Observaciones (motivo obligatorio al rechazar)<textarea name="observaciones" rows={2} maxLength={1000} /></label>
        <div className="pn-acciones">
          <button value="aprobar">{vista === 'avales' ? 'Avalar solicitud' : 'Autorizar solicitud'}</button>
          <button value="rechazar" className="pn-sec">Rechazar</button>
        </div>
      </>}</Accion>}
      {vista === 'propias' && datos.estado === 'PENDIENTE' && (
        confirmar ? <Accion exito="" enviar={async () => {
          await enviar(path + '/cancelar', 'PATCH');
          await completar('Solicitud cancelada.');
        }}>{() => <div className="pn-acciones"><button>Confirmar cancelación</button>
          <button className="pn-sec" type="button" onClick={() => setConfirmar(false)}>Volver</button></div>}</Accion>
        : <button className="pn-sec pn-separado" onClick={() => setConfirmar(true)}>Cancelar solicitud</button>
      )}
      {entrega && datos.tipo === 'CONSUMO' && <Accion exito="" enviar={async () => {
        await enviar('/movimientos/salidas', 'POST', { solicitud_id: datos.id });
        await completar('Entrega de materiales registrada.');
      }}>{() => <button>Confirmar entrega de materiales</button>}</Accion>}
      {entrega && datos.tipo === 'PRESTAMO' && <EntregaPrestamo solicitud={datos} completar={completar} />}
    </>}
  </section>;
}

function EntregaPrestamo({ solicitud, completar }: {
  solicitud: Solicitud & { detalles: Detalle[] }; completar: (mensaje: string) => Promise<void>;
}) {
  const ubicaciones = useUbicaciones();
  const unidades = useDatos<Unidad[]>('/unidades?ubicacion_id=' + solicitud.ubicacion_id);
  const enviar = useEnviar();
  const disponibles = (unidades.datos ?? []).filter(u => u.estado === 'DISPONIBLE');
  const incompleto = solicitud.detalles.some(d => disponibles.filter(u => u.elemento_id === d.elemento_id).length < Number(d.cantidad));
  return <>
    <Aviso tipo="error" texto={unidades.error || ubicaciones.error} />
    {(unidades.cargando || ubicaciones.cargando) ? <p role="status">Cargando unidades y ubicaciones…</p> :
      !unidades.error && !ubicaciones.error && (incompleto ? <p>No hay suficientes unidades disponibles en la ubicación de origen.</p> :
      <Accion exito="" enviar={async f => {
        const seleccionadas = solicitud.detalles.flatMap(d => {
          const ids = f.getAll('unidad-' + d.elemento_id).map(Number);
          if (ids.length !== Number(d.cantidad)) throw new Error(`Selecciona ${d.cantidad} unidades de ${d.nombre}.`);
          return ids;
        });
        const fechaPrevista = String(f.get('fecha')) + ':00-05:00';
        if (new Date(fechaPrevista).getTime() <= Date.now()) throw new Error('La devolución debe programarse para una fecha futura.');
        await enviar('/prestamos', 'POST', {
          solicitud_id: solicitud.id, unidades: seleccionadas, ubicacion_destino_id: Number(f.get('destino')),
          fecha_prevista: fechaPrevista, observaciones: String(f.get('observaciones')).trim() || null,
        });
        await completar('Préstamo registrado y equipos entregados.');
      }}>{() => <>
        <div className="pn-campos">
          <Selector nombre="destino" etiqueta="Ubicación de destino" opciones={ubicaciones.opciones} />
          <label>Devolución prevista (hora de Colombia)<input name="fecha" required type="datetime-local" /></label>
        </div>
        {solicitud.detalles.map(d => <fieldset key={d.elemento_id} className="pn-unidades">
          <legend>{d.nombre} · selecciona {d.cantidad}</legend>
          {disponibles.filter(u => u.elemento_id === d.elemento_id).map(u =>
            <label key={u.id}><input type="checkbox" name={'unidad-' + d.elemento_id} value={u.id} />{u.codigo_inventario}</label>)}
        </fieldset>)}
        <label>Observaciones<textarea name="observaciones" rows={2} /></label>
        <button>Confirmar entrega en préstamo</button>
      </>}</Accion>)}
  </>;
}
