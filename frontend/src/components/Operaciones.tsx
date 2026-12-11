import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import Aviso from './Aviso';
import Tabla from './Tabla';
import type { Columna } from './Tabla';
import { useDatos } from '../hooks/useDatos';
import { textoError } from '../services/errores';

export type Opcion = { id: number; texto: string };

export function Selector({ nombre, etiqueta, opciones, valor, cambiar, inicial = '' }: {
  nombre: string; etiqueta: string; opciones: Opcion[]; valor?: string;
  cambiar?: (valor: string) => void; inicial?: string;
}) {
  return <label>{etiqueta}
    <select name={nombre} required value={valor} defaultValue={valor === undefined ? inicial : undefined}
      onChange={cambiar ? e => cambiar(e.target.value) : undefined}>
      <option value="">Selecciona una opción</option>
      {opciones.map(o => <option key={o.id} value={o.id}>{o.texto}</option>)}
    </select>
  </label>;
}

export function useUbicaciones() {
  const consulta = useDatos<{ id: number; nombre: string; activo: boolean }[]>('/ubicaciones');
  const opciones = (consulta.datos ?? []).filter(u => u.activo).map(u => ({ id: u.id, texto: u.nombre }));
  return { ...consulta, opciones };
}

export function Cabecera({ titulo, descripcion }: { titulo: string; descripcion: string }) {
  return <header className="pn-encabezado">
    <h1>{titulo}</h1>
    <p className="pn-sub">{descripcion}</p>
  </header>;
}

export function Resultados({ consulta, columnas, filas }: {
  consulta: { cargando: boolean; error: string; datos: unknown[] | null };
  columnas?: Columna[];
  filas?: unknown[];
}) {
  if (consulta.cargando) return <p role="status">Cargando…</p>;
  if (consulta.error) return <Aviso tipo="error" texto={consulta.error} />;
  return <Tabla filas={filas ?? consulta.datos ?? []} columnas={columnas} />;
}

export function Accion({ children, enviar, exito }: {
  children: (ocupado: boolean) => ReactNode;
  enviar: (datos: FormData, boton: string) => Promise<void>;
  exito: string;
}) {
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (ocupado) return;
    const boton = (evento.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    setOcupado(true);
    setMensaje('');
    setError('');
    try {
      await enviar(new FormData(evento.currentTarget), boton?.value ?? '');
      setMensaje(exito);
    } catch (e) {
      setError(textoError(e));
    } finally {
      setOcupado(false);
    }
  }

  return <form onSubmit={confirmar} className="pn-operacion">
    <Aviso tipo="error" texto={error} />
    <Aviso tipo="ok" texto={mensaje} />
    <fieldset disabled={ocupado}>{children(ocupado)}</fieldset>
  </form>;
}

export const fecha = (valor: string) => new Date(valor).toLocaleString('es-CO', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota',
});
export const estado = (valor: string) => <span className="pn-tag pn-estado">{valor.replaceAll('_', ' ').toLowerCase()}</span>;
export const columnas = (...campos: [string, string][]): Columna[] =>
  campos.map(([titulo, campo]) => ({ titulo, render: fila => fila[campo] ?? '—' }));
