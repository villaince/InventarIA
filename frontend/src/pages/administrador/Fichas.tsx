import { useState } from 'react';
import type { FormEvent } from 'react';
import Aviso from '../../components/Aviso';
import type { Mensaje } from '../../components/Aviso';
import Tabla from '../../components/Tabla';
import type { Columna } from '../../components/Tabla';
import { useDatos, useEnviar } from '../../hooks/useDatos';
import { textoError } from '../../services/errores';

export default function Fichas() {
  const enviar = useEnviar();
  const fichas = useDatos<any[]>('/fichas');
  const usuarios = useDatos<any[]>('/usuarios?limite=200');
  const [verId, setVerId] = useState<number | null>(null);
  const miembros = useDatos<any[]>(verId ? `/fichas/${verId}/miembros` : null);
  const [rol, setRol] = useState<'APRENDIZ' | 'INSTRUCTOR'>('APRENDIZ');
  const [msg, setMsg] = useState<Mensaje>({ tipo: 'ok', texto: '' });

  // Usuarios activos del rol elegido (si el backend no manda el nombre del rol, muestra todos los activos)
  const activos = (usuarios.datos ?? []).filter((u) => u.activo !== false);
  const delRol = activos.filter((u) => (u.rol ?? u.rol_nombre) === rol);
  const opciones = delRol.length ? delRol : activos;

  async function crear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await enviar('/fichas', 'POST', {
        numero_ficha: String(f.get('numero_ficha')).trim(),
        programa: String(f.get('programa')).trim(),
      });
      setMsg({ tipo: 'ok', texto: 'Ficha creada.' });
      form.reset();
      await fichas.recargar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: textoError(err) });
    }
  }

  async function asignar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const fichaId = Number(f.get('ficha_id'));
    const usuarioId = Number(f.get('usuario_id'));
    const esAprendiz = rol === 'APRENDIZ';
    try {
      await enviar(`/fichas/${fichaId}/${esAprendiz ? 'aprendices' : 'instructores'}`, 'POST', {
        [esAprendiz ? 'aprendiz_id' : 'instructor_id']: usuarioId,
        activo: true,
      });
      setMsg({ tipo: 'ok', texto: 'Usuario asignado a la ficha.' });
      if (verId === fichaId) await miembros.recargar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: textoError(err) });
    }
  }

  const columnas: Columna[] = [
    { titulo: 'ID', render: (f) => f.id },
    { titulo: 'Ficha', render: (f) => f.numero_ficha },
    { titulo: 'Programa', render: (f) => f.programa },
    {
      titulo: 'Miembros',
      render: (f) => (
        <button className="pn-sec pn-peq" onClick={() => setVerId(f.id)}>Ver</button>
      ),
    },
  ];

  return (
    <>
      <div className="pn-titulo">
        <h1>Fichas</h1>
      </div>
      <p className="pn-sub">Crea fichas y asigna aprendices e instructores.</p>

      <Aviso {...msg} />

      <div className="pn-dos">
        <form className="pn-caja" onSubmit={(e) => void crear(e)}>
          <h2>Nueva ficha</h2>
          <div className="pn-campos">
            <label>Número de ficha<input name="numero_ficha" required /></label>
            <label>Programa<input name="programa" required /></label>
          </div>
          <button>Crear ficha</button>
        </form>

        <form className="pn-caja" onSubmit={(e) => void asignar(e)}>
          <h2>Asignar a una ficha</h2>
          <div className="pn-campos">
            <label>
              Ficha
              <select name="ficha_id" required>
                {(fichas.datos ?? []).map((f) => <option key={f.id} value={f.id}>{f.numero_ficha} · {f.programa}</option>)}
              </select>
            </label>
            <label>
              Rol
              <select value={rol} onChange={(e) => setRol(e.target.value as 'APRENDIZ' | 'INSTRUCTOR')}>
                <option value="APRENDIZ">Aprendiz</option>
                <option value="INSTRUCTOR">Instructor</option>
              </select>
            </label>
            <label>
              Usuario
              <select name="usuario_id" required>
                {opciones.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
              </select>
            </label>
          </div>
          <button>Asignar</button>
        </form>
      </div>

      <div className="pn-caja">
        <Aviso tipo="error" texto={fichas.error} />
        {fichas.cargando ? <p className="pn-vacio">Cargando…</p> : <Tabla filas={fichas.datos ?? []} columnas={columnas} />}
      </div>

      {verId && (
        <div className="pn-caja">
          <div className="pn-titulo">
            <h2>Miembros de la ficha {verId}</h2>
            <button className="pn-sec pn-peq" onClick={() => setVerId(null)}>Cerrar</button>
          </div>
          <Aviso tipo="error" texto={miembros.error} />
          {miembros.cargando ? <p className="pn-vacio">Cargando…</p> : <Tabla filas={miembros.datos ?? []} />}
        </div>
      )}
    </>
  );
}