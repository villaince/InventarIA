import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import { RUTA_POR_ROL } from '../types/roles';
import type { Rol } from '../types/roles';

// Solo deja pasar si hay sesión y el rol coincide con el panel
export default function RutaProtegida({ rol, children }: { rol: Rol; children: ReactNode }) {
  const { sesion } = useAuth();
  if (!sesion) return <Navigate to="/login" replace />;
  if (sesion.usuario.rol !== rol) return <Navigate to={RUTA_POR_ROL[sesion.usuario.rol]} replace />;
  return <>{children}</>;
}