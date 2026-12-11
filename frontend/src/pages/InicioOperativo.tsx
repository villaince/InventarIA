import { Link } from 'react-router-dom';
import { Cabecera } from '../components/Operaciones';
import Aviso from '../components/Aviso';
import { useAuth } from '../context/AuthContext';
import { useDatos } from '../hooks/useDatos';
import type { Rol } from '../types/roles';

const comun = { referencias_activas: 'Referencias activas', prestamos_vencidos: 'Préstamos vencidos' };
const formacion = {
  solicitudes_pendientes: 'Solicitudes pendientes',
  prestamos_pendientes: 'Préstamos pendientes',
  prestamos_propios_proximos: 'Mis alertas de devolución',
};
const metricas: Record<Exclude<Rol, 'ADMINISTRADOR'>, Record<string, string>> = {
  ACOPIO: { ...comun, prestamos_pendientes: 'Préstamos pendientes', incidencias_abiertas: 'Incidencias abiertas' },
  AUTORIZADOR: { ...comun, solicitudes_pendientes: 'Solicitudes pendientes en total' },
  INSTRUCTOR: formacion,
  APRENDIZ: formacion,
};

export default function InicioOperativo({ rol, accesos }: {
  rol: Exclude<Rol, 'ADMINISTRADOR'>; accesos: { ruta: string; texto: string }[];
}) {
  const { sesion } = useAuth();
  const resumen = useDatos<Record<string, number>>('/dashboard');
  return <>
    <Cabecera titulo="Resumen" descripcion={`Hola, ${sesion?.usuario.nombre ?? ''}. Consulta tus indicadores y accede a tus operaciones.`} />
    <Aviso tipo="error" texto={resumen.error} />
    {resumen.cargando && <p role="status">Cargando indicadores…</p>}
    {resumen.datos && !resumen.error && <div className="pn-metricas">
      {Object.entries(metricas[rol]).map(([clave, texto]) => <div key={clave} className="pn-metrica">
        <small>{texto}</small><strong>{resumen.datos?.[clave] ?? '—'}</strong>
      </div>)}
    </div>}
    <section className="pn-caja">
      <h2>Accesos rápidos</h2>
      <div className="pn-accesos">{accesos.map(a => <Link key={a.ruta} to={a.ruta}>{a.texto}<span aria-hidden="true">→</span></Link>)}</div>
    </section>
  </>;
}
