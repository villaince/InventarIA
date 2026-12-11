import Aviso from '../../components/Aviso';
import Tabla from '../../components/Tabla';
import { useAuth } from '../../context/AuthContext';
import { useDatos } from '../../hooks/useDatos';

const ESTADOS = ['unidades_disponibles', 'unidades_prestadas', 'unidades_danadas', 'unidades_perdidas'];

export default function Resumen() {
  const { sesion } = useAuth();
  const dash = useDatos<any>('/dashboard');
  const vencidos = useDatos<any[]>('/prestamos/vencidos');

  // El dashboard puede venir como objeto o como lista de un elemento
  const d: Record<string, any> = (Array.isArray(dash.datos) ? dash.datos[0] : dash.datos) ?? {};
  const total = Math.max(1, Number(d.total_unidades_retornables ?? 0));

  function actualizar() {
    void dash.recargar();
    void vencidos.recargar();
  }

  return (
    <>
      <div className="pn-titulo">
        <h1>Resumen</h1>
        <button className="pn-sec" onClick={actualizar}>Actualizar</button>
      </div>
      <p className="pn-sub">Bienvenido, {sesion?.usuario.nombre}.</p>

      <Aviso tipo="error" texto={dash.error} />

      {/* Un cuadro por cada indicador que devuelva el backend */}
      <div className="pn-metricas">
        {Object.entries(d)
          .filter(([, v]) => typeof v !== 'object')
          .map(([k, v]) => (
            <div key={k} className="pn-metrica">
              <small>{k.replaceAll('_', ' ')}</small>
              <strong>{String(v)}</strong>
            </div>
          ))}
      </div>

      {d.total_unidades_retornables !== undefined && (
        <div className="pn-caja">
          <h2>Estado de las unidades</h2>
          {ESTADOS.map((k) => (
            <div key={k} className="pn-barra">
              <label>{k.replace('unidades_', '')} · {d[k] ?? 0}</label>
              <progress value={Number(d[k] ?? 0)} max={total} />
            </div>
          ))}
        </div>
      )}

      <div className="pn-caja">
        <h2>Préstamos vencidos</h2>
        <Aviso tipo="error" texto={vencidos.error} />
        {vencidos.cargando ? (
          <p className="pn-vacio">Cargando…</p>
        ) : (
          <Tabla filas={Array.isArray(vencidos.datos) ? vencidos.datos : []} />
        )}
      </div>
    </>
  );
}