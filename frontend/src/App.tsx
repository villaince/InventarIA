import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import RutaProtegida from './routes/RutaProtegida';
import PanelLayout from './layouts/PanelLayout';
import type { ItemMenu } from './layouts/PanelLayout';
import Login from './pages/auth/Login';
import InicioOperativo from './pages/InicioOperativo';
import Recursos from './pages/Recursos';
import Solicitudes from './pages/Solicitudes';
import NuevaSolicitud from './pages/NuevaSolicitud';
import Prestamos from './pages/Prestamos';
import { Asistente, Incidencias, Movimientos } from './pages/ConsultasPanel';
import { AutorizarTraslado, EjecutarTraslados } from './pages/Traslados';
import Resumen from './pages/administrador/Resumen';
import Usuarios from './pages/administrador/Usuarios';
import Inventario from './pages/administrador/Inventario';
import Catalogos from './pages/administrador/Catalogos';
import Fichas from './pages/administrador/Fichas';
import Reportes from './pages/administrador/Reportes';
import { RUTA_POR_ROL } from './types/roles';
import type { Rol } from './types/roles';
import type { ReactNode } from 'react';

const MENU_ADMIN: ItemMenu[] = [
  { a: '/administrador', texto: 'Resumen', fin: true },
  { a: '/administrador/usuarios', texto: 'Usuarios' },
  { a: '/administrador/inventario', texto: 'Inventario' },
  { a: '/administrador/catalogos', texto: 'Catálogos' },
  { a: '/administrador/fichas', texto: 'Fichas' },
  { a: '/administrador/reportes', texto: 'Reportes' },
  { a: '/administrador/asistente', texto: 'Asistente IA' },
];

type RolOperativo = Exclude<Rol, 'ADMINISTRADOR'>;
type Pantalla = [ruta: string, texto: string, pagina: ReactNode];

const consulta: Pantalla[] = [
  ['movimientos', 'Movimientos', <Movimientos />],
  ['reportes', 'Reportes', <Reportes />],
];
const formacion: Pantalla[] = [
  ['inventario', 'Inventario', <Recursos />],
  ['nueva-solicitud', 'Nueva solicitud', <NuevaSolicitud />],
  ['solicitudes', 'Mis solicitudes', <Solicitudes vista="propias" />],
  ['prestamos', 'Mis préstamos', <Prestamos vista="propios" />],
  ['incidencias', 'Mis reportes', <Incidencias />],
];
const asistente: Pantalla = ['asistente', 'Asistente IA', <Asistente />];
const paneles: Record<RolOperativo, { titulo: string; pantallas: Pantalla[] }> = {
  ACOPIO: {
    titulo: 'Encargado de acopio',
    pantallas: [
      ['inventario', 'Inventario e ingresos', <Inventario />],
      ['entregas', 'Entregas autorizadas', <Solicitudes vista="entregas" />],
      ['prestamos', 'Préstamos y devoluciones', <Prestamos vista="acopio" />],
      ['traslados', 'Traslados', <EjecutarTraslados />],
      ['incidencias', 'Incidencias', <Incidencias acopio />],
      ...consulta, asistente,
    ],
  },
  AUTORIZADOR: {
    titulo: 'Autorizador',
    pantallas: [
      ['solicitudes', 'Por autorizar', <Solicitudes vista="autorizacion" />],
      ['historial-solicitudes', 'Historial de solicitudes', <Solicitudes vista="historial" />],
      ['inventario', 'Inventario', <Recursos />],
      ['traslados', 'Autorizar traslados', <AutorizarTraslado />],
      ...consulta, asistente,
    ],
  },
  INSTRUCTOR: {
    titulo: 'Instructor',
    pantallas: [
      ['avales', 'Avales pendientes', <Solicitudes vista="avales" />],
      ['solicitudes-fichas', 'Solicitudes por ficha', <Solicitudes vista="fichas" />],
      ['prestamos-fichas', 'Préstamos por ficha', <Prestamos vista="fichas" />],
      ...formacion, asistente,
    ],
  },
  APRENDIZ: { titulo: 'Aprendiz', pantallas: [...formacion, asistente] },
};

// Cualquier ruta desconocida lleva al panel del usuario o al login
function Inicio() {
  const { sesion } = useAuth();
  return <Navigate to={sesion ? RUTA_POR_ROL[sesion.usuario.rol] : '/login'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Panel administrador */}
          <Route
            path="/administrador"
            element={
              <RutaProtegida rol="ADMINISTRADOR">
                <PanelLayout titulo="Administrador" items={MENU_ADMIN} />
              </RutaProtegida>
            }
          >
            <Route index element={<Resumen />} />
            <Route path="usuarios" element={<Usuarios />} />
            <Route path="inventario" element={<Inventario />} />
            <Route path="catalogos" element={<Catalogos />} />
            <Route path="fichas" element={<Fichas />} />
            <Route path="reportes" element={<Reportes />} />
            <Route path="asistente" element={<Asistente />} />
          </Route>

          {(Object.keys(paneles) as RolOperativo[]).map(rol => {
            const { titulo, pantallas } = paneles[rol];
            const base = RUTA_POR_ROL[rol];
            const menu = pantallas.map(([ruta, texto]) => ({ a: base + '/' + ruta, texto }));
            return <Route key={rol} path={base} element={
              <RutaProtegida rol={rol}>
                <PanelLayout titulo={titulo} items={[{ a: base, texto: 'Resumen', fin: true }, ...menu]} />
              </RutaProtegida>
            }>
              <Route index element={<InicioOperativo rol={rol} accesos={menu.slice(0, 3).map(i => ({ ruta: i.a, texto: i.texto }))} />} />
              {pantallas.map(([ruta, , pagina]) => <Route key={ruta} path={ruta} element={<div key={ruta}>{pagina}</div>} />)}
            </Route>;
          })}

          <Route path="*" element={<Inicio />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
