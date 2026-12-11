import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Accion, Cabecera, Selector, useUbicaciones } from '../components/Operaciones';
import Aviso from '../components/Aviso';
import { useAuth } from '../context/AuthContext';
import { useDatos, useEnviar } from '../hooks/useDatos';

export type Ficha = { id: number; numero_ficha: string; programa: string };
export type Recurso = {
  elemento_id: number; nombre: string; codigo: string; tipo: string;
  ubicacion_id: number | null; cantidad_disponible: number; unidad_medida: string;
};

export default function NuevaSolicitud() {
  const { sesion } = useAuth();
  const aprendiz = sesion?.usuario.rol === 'APRENDIZ';
  const enviar = useEnviar();
  const fichas = useDatos<Ficha[]>('/fichas');
  const ubicaciones = useUbicaciones();
  const [ubicacion, setUbicacion] = useState('');
  const [tipo, setTipo] = useState('CONSUMO');
  const siguienteFila = useRef(1);
  const [filas, setFilas] = useState([{ clave: 0, elemento: '' }]);
  const [creada, setCreada] = useState<number | null>(null);
  const recursos = useDatos<Recurso[]>(ubicacion ? '/elementos?ubicacion_id=' + ubicacion : null);
  const disponibles = (recursos.datos ?? []).filter(r => String(r.ubicacion_id) === ubicacion &&
    Number(r.cantidad_disponible) > 0 && r.tipo === (tipo === 'CONSUMO' ? 'CONSUMIBLE' : 'RETORNABLE'));

  function reiniciarFilas() {
    setFilas([{ clave: siguienteFila.current++, elemento: '' }]);
  }

  return <>
    <Cabecera titulo="Nueva solicitud" descripcion={aprendiz
      ? 'El instructor de tu ficha debe avalar la solicitud antes de que pase a autorización.'
      : 'Las solicitudes de tu ficha pasan directamente a autorización institucional.'} />
    <section className="pn-caja">
      <Aviso tipo="error" texto={fichas.error || ubicaciones.error || recursos.error} />
      {fichas.cargando || ubicaciones.cargando ? <p role="status">Cargando…</p> :
        fichas.datos?.length === 0 ? <p>Necesitas una ficha activa asignada para solicitar recursos.</p> :
        creada ? <>
          <Aviso tipo="ok" texto={`Solicitud #${creada} registrada.`} />
          <div className="pn-acciones">
            <Link to="../solicitudes">Ver solicitudes</Link>
            <button onClick={() => { setCreada(null); reiniciarFilas(); }}>Crear otra solicitud</button>
          </div>
        </> :
        <Accion exito="" enviar={async f => {
          const detalles = f.getAll('elemento').map((id, i) => ({
            elemento_id: Number(id), cantidad: Number(f.getAll('cantidad')[i]),
          }));
          if (new Set(detalles.map(d => d.elemento_id)).size !== detalles.length) {
            throw new Error('Agrupa la cantidad de cada recurso en una sola línea.');
          }
          if (tipo === 'PRESTAMO' && detalles.reduce((total, d) => total + d.cantidad, 0) > 100) {
            throw new Error('Cada solicitud de préstamo admite hasta 100 unidades.');
          }
          const nueva = await enviar('/solicitudes', 'POST', {
            ficha_id: Number(f.get('ficha')), ubicacion_id: Number(ubicacion), tipo,
            finalidad: String(f.get('finalidad')).trim(), detalles,
          });
          setCreada(nueva.id);
        }}>
          {ocupado => <>
            <div className="pn-campos">
              <Selector nombre="ficha" etiqueta="Ficha" opciones={(fichas.datos ?? []).map(f => ({
                id: f.id, texto: f.numero_ficha + ' · ' + f.programa,
              }))} />
              <Selector nombre="ubicacion" etiqueta="Ubicación de origen" opciones={ubicaciones.opciones}
                valor={ubicacion} cambiar={v => { setUbicacion(v); reiniciarFilas(); }} />
              <label>Tipo<select value={tipo} onChange={e => { setTipo(e.target.value); reiniciarFilas(); }}>
                <option value="CONSUMO">Consumo de materiales</option><option value="PRESTAMO">Préstamo de equipos</option>
              </select></label>
            </div>
            <label>Finalidad<textarea name="finalidad" required maxLength={1000} rows={3} /></label>
            {ubicacion && recursos.cargando && <p role="status">Cargando recursos…</p>}
            {ubicacion && !recursos.cargando && !recursos.error && !disponibles.length && <p>No hay recursos disponibles para esta selección.</p>}
            {!recursos.cargando && !recursos.error && disponibles.length > 0 && filas.map((fila, i) => {
              const recurso = disponibles.find(r => String(r.elemento_id) === fila.elemento);
              return <div className="pn-linea" key={fila.clave}>
                <Selector nombre="elemento" etiqueta={`Recurso ${i + 1}`} valor={fila.elemento}
                  cambiar={v => setFilas(filas.map(actual => actual.clave === fila.clave ? { ...actual, elemento: v } : actual))}
                  opciones={disponibles.map(r => ({
                    id: r.elemento_id, texto: `${r.codigo} · ${r.nombre} (${r.cantidad_disponible} ${r.unidad_medida})`,
                  }))} />
                <label>Cantidad<input key={fila.elemento} name="cantidad" required type="number"
                  min={tipo === 'CONSUMO' ? '.01' : '1'} max={recurso?.cantidad_disponible}
                  step={tipo === 'CONSUMO' ? '.01' : '1'} /></label>
                <button type="button" className="pn-sec" disabled={filas.length === 1} onClick={() =>
                  setFilas(filas.filter(actual => actual.clave !== fila.clave))}>Quitar</button>
              </div>;
            })}
            <div className="pn-acciones">
              <button type="button" className="pn-sec" disabled={!disponibles.length || filas.length >= Math.min(50, disponibles.length)}
                onClick={() => setFilas([...filas, { clave: siguienteFila.current++, elemento: '' }])}>Añadir recurso</button>
              <button disabled={ocupado || recursos.cargando || !!recursos.error || !filas.every(f => f.elemento) || !disponibles.length}>
                {ocupado ? 'Enviando…' : 'Enviar solicitud'}
              </button>
            </div>
          </>}
        </Accion>}
    </section>
  </>;
}
