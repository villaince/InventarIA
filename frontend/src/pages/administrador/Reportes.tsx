import { useState } from 'react';
import type { FormEvent } from 'react';
import Aviso from '../../components/Aviso';
import type { Mensaje } from '../../components/Aviso';
import { useAuth } from '../../context/AuthContext';
import { useDatos } from '../../hooks/useDatos';
import { download } from '../../services/api';
import { textoError } from '../../services/errores';

export default function Reportes() {
  const { sesion } = useAuth();
  const ubicaciones = useDatos<any[]>('/ubicaciones');
  const [msg, setMsg] = useState<Mensaje>({ tipo: 'ok', texto: '' });

  async function descargar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const desde = String(f.get('desde') ?? '');
    const hasta = String(f.get('hasta') ?? '');
    if (desde && hasta && desde > hasta) {
      setMsg({ tipo: 'error', texto: 'La fecha inicial debe ser anterior o igual a la fecha final.' });
      return;
    }
    const q = new URLSearchParams();
    for (const [k, v] of f) if (v) q.set(k, String(v)); // solo manda los filtros llenos
    try {
      await download('/reportes/consumos?' + q.toString(), sesion?.token ?? '');
      setMsg({ tipo: 'ok', texto: 'Reporte descargado.' });
    } catch (err) {
      setMsg({ tipo: 'error', texto: textoError(err) });
    }
  }

  return (
    <>
      <div className="pn-titulo">
        <h1>Reportes</h1>
      </div>
      <p className="pn-sub">Consumo de materiales en CSV, se abre directo en Excel.</p>

      <Aviso {...msg} />

      <form className="pn-caja" onSubmit={(e) => void descargar(e)}>
        <h2>Consumos de materiales</h2>
        <div className="pn-campos">
          <label>Desde<input type="date" name="desde" /></label>
          <label>Hasta<input type="date" name="hasta" /></label>
          <label>
            Ubicación
            <select name="ubicacion_id">
              <option value="">Todas</option>
              {(ubicaciones.datos ?? []).map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
            </select>
          </label>
        </div>
        <button>Descargar CSV</button>
      </form>
    </>
  );
}
