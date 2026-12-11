import { useState } from 'react';
import { Accion, Cabecera, columnas, estado, fecha, Resultados } from '../components/Operaciones';
import Aviso from '../components/Aviso';
import Tabla from '../components/Tabla';
import { useDatos, useEnviar } from '../hooks/useDatos';

export function Movimientos() {
  const consulta = useDatos<unknown[]>('/movimientos');
  return <>
    <Cabecera titulo="Historial de movimientos" descripcion="Consulta la trazabilidad de las operaciones más recientes." />
    <section className="pn-caja"><Resultados consulta={consulta} columnas={[
      { titulo: 'Fecha', render: m => fecha(m.fecha_movimiento) },
      ...columnas(['Movimiento', 'tipo_movimiento'], ['Elemento', 'nombre'], ['Cantidad', 'cantidad'],
        ['Origen', 'origen'], ['Destino', 'destino'], ['Responsable', 'responsable']),
    ]} /></section>
  </>;
}

type Incidencia = { id: number; estado: string; codigo_inventario: string; descripcion: string };

export function Incidencias({ acopio = false }: { acopio?: boolean }) {
  const consulta = useDatos<Incidencia[]>('/incidencias');
  const enviar = useEnviar();
  const [seleccion, setSeleccion] = useState<Incidencia | null>(null);
  const [mensaje, setMensaje] = useState('');
  return <>
    <Cabecera titulo={acopio ? 'Incidencias' : 'Mis reportes'} descripcion={acopio
      ? 'Revisa los reportes de daño y pérdida.' : 'Consulta el estado de los daños que has reportado.'} />
    <Aviso tipo="ok" texto={mensaje} />
    {seleccion && <section className="pn-caja">
      <h2>Incidencia #{seleccion.id} · {seleccion.codigo_inventario}</h2>
      <p className="pn-texto">{seleccion.descripcion}</p>
      <Accion key={seleccion.id} exito="" enviar={async (f, boton) => {
        if (!boton) return;
        await enviar(`/incidencias/${seleccion.id}/validar`, 'PATCH', {
          confirmar: boton === 'confirmar', observaciones: String(f.get('observaciones')).trim() || null,
        });
        setSeleccion(null);
        setMensaje('Incidencia actualizada.');
        await consulta.recargar();
      }}>{() => <>
        <label>Observaciones<textarea name="observaciones" maxLength={1000} rows={2} /></label>
        <div className="pn-acciones"><button value="confirmar">Pasar a revisión</button>
          <button className="pn-sec" value="descartar">Descartar</button>
          <button className="pn-sec" type="button" onClick={() => setSeleccion(null)}>Cerrar</button>
        </div>
      </>}</Accion>
    </section>}
    <section className="pn-caja"><Resultados consulta={consulta} columnas={[
      ...columnas(['Incidencia', 'id'], ['Código individual', 'codigo_inventario'], ['Tipo', 'tipo'], ['Descripción', 'descripcion']),
      { titulo: 'Estado', render: i => estado(i.estado) },
      ...(acopio ? [{ titulo: 'Acción', render: (i: Incidencia) => i.estado === 'ABIERTA' ?
        <button className="pn-sec pn-peq" onClick={() => { setSeleccion(i); setMensaje(''); }}>Validar reporte</button> : '—',
      }] : []),
    ]} /></section>
  </>;
}

export function Asistente() {
  const enviar = useEnviar();
  const [pregunta, setPregunta] = useState('');
  const [resultado, setResultado] = useState<{ respuesta: string; fuente: string; datos: unknown[] } | null>(null);
  return <>
    <Cabecera titulo="Asistente de inventario" descripcion="Consulta disponibilidad y operaciones dentro del alcance de tu rol." />
    <section className="pn-caja">
      <Accion exito="" enviar={async f => {
        setResultado(null);
        const consulta = String(f.get('pregunta')).trim();
        if (consulta.length < 2) throw new Error('Escribe una pregunta de al menos dos caracteres.');
        setResultado(await enviar('/ia/consulta', 'POST', { pregunta: consulta }));
      }}>{ocupado => <>
        <label>Pregunta<textarea name="pregunta" required minLength={2} maxLength={500} rows={3}
          value={pregunta} onChange={e => setPregunta(e.target.value)} /></label>
        <div className="pn-sugerencias" role="group" aria-label="Preguntas sugeridas">
          {['¿Cuántas solicitudes están pendientes?', '¿Qué materiales están por agotarse?', '¿Qué equipos están dañados?'].map(texto =>
            <button key={texto} type="button" className="pn-sec pn-peq" onClick={() => setPregunta(texto)}>{texto}</button>
          )}
        </div>
        <button>{ocupado ? 'Consultando…' : 'Consultar'}</button>
      </>}</Accion>
    </section>
    {resultado && <section className="pn-caja" aria-live="polite">
      <h2>Respuesta</h2><p className="pn-texto">{resultado.respuesta}</p>
      <p className="pn-nota">{resultado.fuente}</p>
      {resultado.datos.length > 0 && <Tabla filas={resultado.datos} />}
    </section>}
  </>;
}
