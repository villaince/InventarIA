import { useState } from 'react';
import type { FormEvent } from 'react';
import Aviso from '../../components/Aviso';
import type { Mensaje } from '../../components/Aviso';
import Tabla from '../../components/Tabla';
import { useDatos, useEnviar } from '../../hooks/useDatos';
import { textoError } from '../../services/errores';

// Lista + formulario para un catálogo simple (nombre y descripción)
function Catalogo({ ruta, titulo }: { ruta: string; titulo: string }) {
  const enviar = useEnviar();
  const lista = useDatos<any[]>(ruta);
  const [msg, setMsg] = useState<Mensaje>({ tipo: 'ok', texto: '' });

  async function crear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const cuerpo: Record<string, unknown> = { nombre: String(f.get('nombre')).trim() };
    const descripcion = String(f.get('descripcion') ?? '').trim();
    if (descripcion) cuerpo.descripcion = descripcion;
    try {
      await enviar(ruta, 'POST', cuerpo);
      setMsg({ tipo: 'ok', texto: 'Registro creado.' });
      form.reset();
      await lista.recargar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: textoError(err) });
    }
  }

  return (
    <div className="pn-caja">
      <h2>{titulo}</h2>
      <form onSubmit={(e) => void crear(e)}>
        <div className="pn-campos">
          <label>Nombre<input name="nombre" required /></label>
          <label>Descripción (opcional)<input name="descripcion" /></label>
        </div>
        <button>Agregar</button>
      </form>
      <div style={{ marginTop: 16 }}>
        <Aviso {...msg} />
        <Aviso tipo="error" texto={lista.error} />
        {lista.cargando ? <p className="pn-vacio">Cargando…</p> : <Tabla filas={lista.datos ?? []} />}
      </div>
    </div>
  );
}

export default function Catalogos() {
  return (
    <>
      <div className="pn-titulo">
        <h1>Categorías y ubicaciones</h1>
      </div>
      <p className="pn-sub">Organiza cómo se clasifican y dónde se guardan los recursos.</p>
      <div className="pn-dos">
        <Catalogo ruta="/categorias" titulo="Categorías" />
        <Catalogo ruta="/ubicaciones" titulo="Ubicaciones" />
      </div>
    </>
  );
}