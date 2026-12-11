import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from '../services/api';
import { textoError } from '../services/errores';
import { useAuth } from '../context/AuthContext';

// Carga datos de un endpoint con el token de la sesión. Si path es null no consulta nada.
export function useDatos<T = any>(path: string | null) {
  const { sesion } = useAuth();
  const token = sesion?.token ?? '';
  const secuencia = useRef(0);
  const [resultado, setResultado] = useState<{
    path: string; token: string; datos: T | null; cargando: boolean; error: string;
  } | null>(null);
  const actual = resultado?.path === path && resultado.token === token ? resultado : null;

  const recargar = useCallback(async () => {
    const consulta = ++secuencia.current;
    if (path === null) return;
    const base = { path, token, datos: null, cargando: false, error: '' };
    setResultado({ ...base, cargando: true });
    try {
      const datos: T = await request(path, token);
      if (consulta === secuencia.current) setResultado({ ...base, datos });
    } catch (e) {
      if (consulta === secuencia.current) setResultado({ ...base, error: textoError(e) });
    }
  }, [path, token]);

  useEffect(() => {
    void recargar();
    return () => { secuencia.current += 1; };
  }, [recargar]);

  return {
    datos: actual?.datos ?? null,
    cargando: actual?.cargando ?? path !== null,
    error: actual?.error ?? '',
    recargar,
  };
}

// Devuelve una función para POST / PATCH con el token de la sesión
export function useEnviar() {
  const { sesion } = useAuth();
  return (path: string, metodo = 'POST', cuerpo?: unknown) =>
    request(path, sesion?.token ?? '', metodo, cuerpo);
}
