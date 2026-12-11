import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { request } from '../services/api';
import type { Rol } from '../types/roles';

export type Usuario = { id: number; nombre: string; correo: string; rol: Rol };
type Sesion = { token: string; usuario: Usuario };
type Contexto = {
  sesion: Sesion | null;
  login: (correo: string, contrasena: string) => Promise<void>;
  logout: () => Promise<void>;
};

const CLAVE = 'inventra_sesion';
const AuthContext = createContext<Contexto | null>(null);

// Recupera la sesión guardada (para que F5 no te saque)
function leerSesion(): Sesion | null {
  try {
    const raw = sessionStorage.getItem(CLAVE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion | null>(leerSesion);

  async function login(correo: string, contrasena: string) {
    const v = await request('/auth/login', '', 'POST', {
      correo: correo.trim().toLowerCase(),
      contrasena,
    });
    const nueva: Sesion = { token: v.access_token, usuario: v.usuario };
    sessionStorage.setItem(CLAVE, JSON.stringify(nueva));
    setSesion(nueva);
  }

  async function logout() {
    if (sesion) {
      try {
        await request('/auth/logout', sesion.token, 'POST');
      } catch {
        // si falla el servidor, igual cerramos la sesión local
      }
    }
    sessionStorage.removeItem(CLAVE);
    setSesion(null);
  }

  return <AuthContext.Provider value={{ sesion, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}