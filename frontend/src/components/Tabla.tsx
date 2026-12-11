import type { ReactNode } from 'react';

export type Columna = { titulo: string; render: (fila: any) => ReactNode };

const OCULTAS = ['contrasena_hash'];

function valor(v: unknown): ReactNode {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

// Si no le pasas columnas, usa las llaves del primer registro
export default function Tabla({ filas, columnas }: { filas: any[]; columnas?: Columna[] }) {
  if (!filas.length) return <p className="pn-vacio">No hay registros.</p>;

  const cols: Columna[] =
    columnas ??
    Object.keys(filas[0])
      .filter((k) => !OCULTAS.includes(k))
      .map((k) => ({ titulo: k.replaceAll('_', ' '), render: (f: any) => valor(f[k]) }));

  return (
    <div className="pn-scroll">
      <table>
        <thead>
          <tr>{cols.map((c) => <th key={c.titulo}>{c.titulo}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i}>{cols.map((c) => <td key={c.titulo}>{c.render(f)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}