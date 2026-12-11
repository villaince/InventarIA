import { useState } from 'react';
import { Accion, Cabecera, columnas, estado, fecha, Resultados, Selector, useUbicaciones } from '../components/Operaciones';
import Aviso from '../components/Aviso';
import { useAuth } from '../context/AuthContext';
import { useDatos, useEnviar } from '../hooks/useDatos';
import type { Ficha } from './NuevaSolicitud';

type Prestamo = {
  id: number; receptor: string; receptor_id: number; ficha_id: number | null;
  estado: string; fecha_prevista_devolucion: string;
};
type Unidad = { id: number; nombre: string; codigo_inventario: string; resuelto: boolean; ubicacion_origen_id: number };

export default function Prestamos({ vista }: { vista: 'acopio' | 'propios' | 'fichas' }) {
  const { sesion } = useAuth();
  const prestamos = useDatos<Prestamo[]>('/prestamos');
  const fichas = useDatos<Ficha[]>(vista === 'fichas' ? '/fichas' : null);
  const alertas = useDatos<{ id: number; vencido: boolean }[]>(vista === 'propios' ? '/mis-prestamos/alertas' : null);
  const [seleccion, setSeleccion] = useState<Prestamo | null>(null);
  const [ficha, setFicha] = useState('');
  const [mensaje, setMensaje] = useState('');
  const filas = (prestamos.datos ?? []).filter(p => {
    if (vista === 'propios') return p.receptor_id === sesion?.usuario.id;
    if (vista === 'fichas') return fichas.datos?.some(f => f.id === p.ficha_id) && (!ficha || Number(ficha) === p.ficha_id);
    return true;
  });

  return <>
    <Cabecera titulo={vista === 'acopio' ? 'Préstamos y devoluciones' : vista === 'fichas' ? 'Préstamos por ficha' : 'Mis préstamos'}
      descripcion={vista === 'acopio' ? 'Consulta los préstamos y registra la devolución o pérdida por unidad.'
        : 'Consulta fechas de devolución y equipos asociados a cada préstamo.'} />
    <Aviso tipo="ok" texto={mensaje} />
    {alertas.error && <Aviso tipo="error" texto={alertas.error} />}
    {seleccion && <DetallePrestamo key={seleccion.id} prestamo={seleccion} vista={vista}
      cerrar={() => setSeleccion(null)} completar={async texto => {
        setMensaje(texto);
        setSeleccion(null);
        await prestamos.recargar();
        if (vista === 'propios') await alertas.recargar();
      }} />}
    <section className="pn-caja">
      {vista === 'fichas' && <div className="pn-filtros"><label>Ficha<select value={ficha} onChange={e => {
        setFicha(e.target.value); setSeleccion(null);
      }}>
        <option value="">Todas mis fichas</option>
        {fichas.datos?.map(f => <option key={f.id} value={f.id}>{f.numero_ficha} · {f.programa}</option>)}
      </select></label></div>}
      <Resultados consulta={fichas.error || fichas.cargando ? fichas : prestamos} filas={filas} columnas={[
        ...columnas(['Préstamo', 'id'], ['Receptor', 'receptor']),
        { titulo: 'Devolución prevista', render: p => fecha(p.fecha_prevista_devolucion) },
        { titulo: 'Estado', render: p => {
          const alerta = alertas.datos?.find(a => a.id === p.id);
          if (alerta) return estado(alerta.vencido ? 'VENCIDO' : 'PRÓXIMO A VENCER');
          if (p.estado === 'PENDIENTE' && new Date(p.fecha_prevista_devolucion).getTime() < Date.now()) return estado('VENCIDO');
          return estado(p.estado);
        } },
        { titulo: 'Detalle', render: p => <button className="pn-sec pn-peq" aria-label={`Ver préstamo ${p.id}`}
          onClick={() => { setSeleccion(p); setMensaje(''); }}>Ver detalle</button> },
      ]} />
    </section>
  </>;
}

function DetallePrestamo({ prestamo, vista, cerrar, completar }: {
  prestamo: Prestamo; vista: 'acopio' | 'propios' | 'fichas';
  cerrar: () => void; completar: (texto: string) => Promise<void>;
}) {
  const detalle = useDatos<Prestamo & { detalles: Unidad[] }>('/prestamos/' + prestamo.id);
  const [unidad, setUnidad] = useState<Unidad | null>(null);
  return <section className="pn-caja">
    <div className="pn-titulo"><h2>Préstamo #{prestamo.id} · {prestamo.receptor}</h2>
      <button className="pn-sec pn-peq" onClick={cerrar}>Cerrar detalle</button></div>
    <Resultados consulta={{ ...detalle, datos: detalle.datos?.detalles ?? null }} columnas={[
      ...columnas(['Recurso', 'nombre'], ['Código individual', 'codigo_inventario']),
      { titulo: 'Custodia', render: u => u.resuelto ? 'Resuelta' : 'Pendiente' },
      ...(vista !== 'fichas' ? [{ titulo: 'Acción', render: (u: Unidad) =>
        !u.resuelto && detalle.datos?.estado === 'PENDIENTE' ?
          <button className="pn-sec pn-peq" onClick={() => setUnidad(u)}>
            {vista === 'acopio' ? 'Registrar devolución' : 'Reportar daño'}
          </button> : '—',
      }] : []),
    ]} />
    {unidad && <OperacionUnidad key={unidad.id} unidad={unidad} prestamo={prestamo.id}
      devolucion={vista === 'acopio'} completar={completar} />}
  </section>;
}

function OperacionUnidad({ unidad, prestamo, devolucion, completar }: {
  unidad: Unidad; prestamo: number; devolucion: boolean; completar: (texto: string) => Promise<void>;
}) {
  const enviar = useEnviar();
  const [condicion, setCondicion] = useState('DISPONIBLE');
  return <Accion exito="" enviar={async f => {
    const observaciones = String(f.get('observaciones')).trim();
    if (devolucion) {
      const ubicacion = Number(f.get('ubicacion'));
      if (condicion !== 'PERDIDO' && !ubicacion) throw new Error('Selecciona la ubicación de devolución.');
      await enviar(`/prestamos/${prestamo}/devoluciones`, 'POST', {
        detalle_prestamo_id: unidad.id, estado_fisico: condicion,
        ubicacion_id: condicion === 'PERDIDO' ? null : ubicacion,
        observaciones: observaciones || null,
      });
    } else {
      await enviar(`/prestamos/${prestamo}/reportes-dano`, 'POST', {
        detalle_prestamo_id: unidad.id, descripcion: observaciones,
      });
    }
    await completar(devolucion ? 'Devolución registrada.' : 'Reporte de daño registrado.');
  }}>{() => <>
    <h2>{unidad.nombre} · {unidad.codigo_inventario}</h2>
    {devolucion && <div className="pn-campos">
      <label>Estado físico<select value={condicion} onChange={e => setCondicion(e.target.value)}>
        <option value="DISPONIBLE">Disponible</option><option value="DANADO">Dañado</option><option value="PERDIDO">Perdido</option>
      </select></label>
      {condicion !== 'PERDIDO' && <UbicacionDevolucion origen={unidad.ubicacion_origen_id} />}
    </div>}
    <label>{devolucion ? 'Observaciones' : 'Describe el daño'}
      <textarea name="observaciones" required={!devolucion || condicion !== 'DISPONIBLE'} maxLength={1000} rows={3} />
    </label>
    <button>{devolucion ? 'Confirmar devolución' : 'Enviar reporte'}</button>
  </>}</Accion>;
}

function UbicacionDevolucion({ origen }: { origen: number }) {
  const ubicaciones = useUbicaciones();
  return <div>
    <Aviso tipo="error" texto={ubicaciones.error} />
    {ubicaciones.cargando ? <p role="status">Cargando ubicaciones…</p> :
      <Selector nombre="ubicacion" etiqueta="Ubicación de devolución" opciones={ubicaciones.opciones}
        inicial={ubicaciones.opciones.some(u => u.id === origen) ? String(origen) : ''} />}
  </div>;
}
