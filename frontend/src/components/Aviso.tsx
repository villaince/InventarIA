export type Mensaje = { tipo: 'ok' | 'error'; texto: string };

// Mensaje de éxito o error. Si no hay texto no muestra nada.
export default function Aviso({ tipo, texto }: Mensaje) {
  if (!texto) return null;
  return (
    <p role={tipo === 'error' ? 'alert' : 'status'} className={tipo === 'error' ? 'pn-error' : 'pn-ok'}>
      {texto}
    </p>
  );
}