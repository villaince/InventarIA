import { NavLink, Outlet } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './panel.css';

export type ItemMenu = { a: string; texto: string; fin?: boolean };

// Menú lateral + contenido. Sirve para los 5 paneles, cada uno pasa su menú.
export default function PanelLayout({ titulo, items }: { titulo: string; items: ItemMenu[] }) {
  const { sesion, logout } = useAuth();
  const [menuAbierto, setMenuAbierto] = useState(false);
  return (
    <div className="pn">
      <div className="pn-lateral">
        <div className="pn-marca">
          <div className="pn-logo"><span>I</span> Inventra <b>AI</b></div>
          <div className="pn-rol">{titulo}</div>
        </div>
        <button type="button" className="pn-sec pn-menu-movil" aria-controls="pn-navegacion"
          aria-expanded={menuAbierto} onClick={() => setMenuAbierto(!menuAbierto)}>
          {menuAbierto ? 'Cerrar menú' : 'Menú'}
        </button>

        <div id="pn-navegacion" className={menuAbierto ? 'pn-navegacion abierto' : 'pn-navegacion'}>
        <nav className="pn-menu" aria-label="Menú del panel">
          {items.map((i) => (
            <NavLink key={i.a} to={i.a} end={i.fin} onClick={() => setMenuAbierto(false)}
              className={({ isActive }) => (isActive ? 'activo' : '')}>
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
      </div>

      <main className="pn-contenido">
        <Outlet />
      </main>
    </div>
  );
}
