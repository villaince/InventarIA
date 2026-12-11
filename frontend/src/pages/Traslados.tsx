import { useState } from 'react';
import { Accion, Cabecera, columnas, fecha, Resultados, Selector, useUbicaciones } from '../components/Operaciones';
import Aviso from '../components/Aviso';
import { useDatos, useEnviar } from '../hooks/useDatos';
import type { Recurso } from './NuevaSolicitud';

type Traslado = {
  unidad_id: number | null; elemento_id: number | null; origen_id: number | null;
  destino_id: number; cantidad: string | null; custodio_id: number;
};
type Autorizacion = { autorizacion_id: number; fecha: string; detalles: Traslado };

export function AutorizarTraslado() {
  const enviar = useEnviar();
  const ubicaciones = useUbicaciones();
  const [unidad, setUnidad] = useState(false);
  const [origen, setOrigen] = useState('');
  const [autorizacion, setAutorizacion] = useState<number>();
  const inventario = useDatos<Recurso[]>(!unidad && origen ? '/elementos?ubicacion_id=' + origen : null);
  const opciones = (inventario.datos ?? []).filter(r => r.tipo === 'CONSUMIBLE' &&
    r.ubicacion_id === Number(origen) && Number(r.cantidad_disponible) > 0);
  return <>
    <Cabecera titulo="Autorizar traslado" descripcion="Registra la autorización para que Acopio ejecute el traslado." />
    <section className="pn-caja">
      <Aviso tipo="error" texto={ubicaciones.error || inventario.error} />
      <Accion exito="" enviar={async f => {
        const destino = Number(f.get('destino'));
        if (!unidad && Number(origen) === destino) throw new Error('El origen y el destino deben ser distintos.');
        const resultado = await enviar('/movimientos/traslados/autorizar', 'POST', {
          unidad_id: unidad ? Number(f.get('unidad')) : null,
          elemento_id: unidad ? null : Number(f.get('elemento')),
          origen_id: unidad ? null : Number(origen),
          cantidad: unidad ? null : String(f.get('cantidad')),
          destino_id: destino, custodio_id: Number(f.get('custodio')),
        } satisfies Traslado);
        setAutorizacion(resultado.autorizacion_id);
      }}>{() => <>
        <div className="pn-campos">
          <label>Tipo de recurso<select value={unidad ? 'unidad' : 'consumible'} onChange={e => setUnidad(e.target.value === 'unidad')}>
            <option value="consumible">Consumible</option><option value="unidad">Unidad retornable</option>
          </select></label>
          {unidad ? <label>ID de la unidad<input name="unidad" type="number" min="1" required /></label> : <>
            <Selector nombre="origen" etiqueta="Ubicación de origen" opciones={ubicaciones.opciones} valor={origen} cambiar={setOrigen} />
            <Selector key={origen} nombre="elemento" etiqueta="Elemento" opciones={opciones.map(r => ({
              id: r.elemento_id, texto: r.codigo + ' · ' + r.nombre,
            }))} />
            <label>Cantidad<input name="cantidad" type="number" min=".01" step=".01" required /></label>
          </>}
          <Selector nombre="destino" etiqueta="Ubicación de destino" opciones={ubicaciones.opciones} />
          <label>ID del nuevo custodio<input name="custodio" type="number" min="1" required /></label>
        </div>
        <button>Registrar autorización</button>
      </>}</Accion>
      {autorizacion && <Aviso tipo="ok" texto={`Autorización #${autorizacion} disponible para Acopio.`} />}
    </section>
  </>;
}

export function EjecutarTraslados() {
  const consulta = useDatos<Autorizacion[]>('/movimientos/traslados/autorizaciones');
  const ubicaciones = useUbicaciones();
  const enviar = useEnviar();
  const [seleccion, setSeleccion] = useState<Autorizacion | null>(null);
  const [mensaje, setMensaje] = useState('');
  const ubicacion = (id: number) => ubicaciones.opciones.find(u => u.id === id)?.texto ?? `Ubicación #${id}`;
  return <>
    <Cabecera titulo="Traslados autorizados" descripcion="Consulta las autorizaciones pendientes y confirma el movimiento." />
    <Aviso tipo="ok" texto={mensaje} />
    {seleccion && <section className="pn-caja">
      <h2>Ejecutar traslado #{seleccion.autorizacion_id}</h2>
      <p>Confirma el traslado hacia {ubicacion(seleccion.detalles.destino_id)}.</p>
      <Accion key={seleccion.autorizacion_id} exito="" enviar={async () => {
        await enviar('/movimientos/traslados', 'POST', {
          ...seleccion.detalles, autorizacion_id: seleccion.autorizacion_id,
        });
        setMensaje('Traslado registrado.');
        setSeleccion(null);
        await consulta.recargar();
      }}>{() => <div className="pn-acciones"><button>Confirmar traslado</button>
        <button type="button" className="pn-sec" onClick={() => setSeleccion(null)}>Volver</button></div>}</Accion>
    </section>}
    <section className="pn-caja"><Resultados consulta={consulta} columnas={[
      ...columnas(['Autorización', 'autorizacion_id']),
      { titulo: 'Fecha', render: a => fecha(a.fecha) },
      { titulo: 'Recurso', render: a => a.detalles.unidad_id ? `Unidad #${a.detalles.unidad_id}` : `Elemento #${a.detalles.elemento_id}` },
      { titulo: 'Cantidad', render: a => a.detalles.cantidad ?? 1 },
      { titulo: 'Origen', render: a => a.detalles.origen_id ? ubicacion(a.detalles.origen_id) : 'Ubicación actual de la unidad' },
      { titulo: 'Destino', render: a => ubicacion(a.detalles.destino_id) },
      { titulo: 'Custodio', render: a => a.detalles.custodio_id },
      { titulo: 'Acción', render: a => <button className="pn-sec pn-peq" onClick={() => {
        setMensaje(''); setSeleccion(a);
      }}>Revisar traslado</button> },
    ]} /></section>
  </>;
}
