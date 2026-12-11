import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './panel.css';

export type ItemMenu = { a: string; texto: string; fin?: boolean };

// Menú lateral + contenido. Sirve para los 5 paneles, cada uno pasa su menú.
export default function PanelLayout({ titulo, items }: { titulo: string; items: ItemMenu[] }) {
  const { sesion, logout } = useAuth();
  return (
    <div className="pn">
      <div className="pn-lateral">
        <div className="pn-logo"><span>I</span> Inventra <b>AI</b></div>
        <div className="pn-rol">{titulo}</div>

        <nav className="pn-menu" aria-label="Menú del panel">
          {items.map((i) => (
            <NavLink key={i.a} to={i.a} end={i.fin} className={({ isActive }) => (isActive ? 'activo' : '')}>
              {i.texto}
            </NavLink>
          ))}
        </nav>

        <div className="pn-usuario">
          <b>{sesion?.usuario.nombre}</b>
          <small>{sesion?.usuario.correo}</small>
          <button className="pn-sec" onClick={() => void logout()}>Cerrar sesión</button>
        </div>
      </div>

      <main className="pn-contenido">
        <Outlet />
      </main>
    </div>
  );
}
