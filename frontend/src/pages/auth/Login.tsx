import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { RUTA_POR_ROL } from '../../types/roles';
import './login.css';

// Usuarios del script SQL (solo para pruebas, puedes borrar este bloque luego)
const DEMO = [
  ['Administrador', 'admin@inventra.test'],
  ['Acopio', 'acopio@inventra.test'],
  ['Autorizador', 'autorizador@inventra.test'],
  ['Instructor', 'instructor@inventra.test'],
  ['Aprendiz', 'aprendiz@inventra.test'],
] as const;
const CLAVE_DEMO = 'Inventra2026!';

// Convierte el error del backend en un mensaje corto
function mensaje(e: unknown) {
  const m = e instanceof Error ? e.message : '';
  if (m.includes('Failed to fetch') || m.includes('NetworkError') || m === 'Error de conexión')
    return 'No se pudo conectar con el servidor.';
  if (m.startsWith('[') || m.startsWith('{')) return 'Revisa el correo y la contraseña.';
  return m || 'No se pudo iniciar sesión.';
}

export default function Login() {
  const { sesion, login } = useAuth();
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [ver, setVer] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  // Si ya hay sesión, va directo a su panel
  if (sesion) return <Navigate to={RUTA_POR_ROL[sesion.usuario.rol]} replace />;

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      await login(correo, clave); // al quedar la sesión, el Navigate de arriba redirige
    } catch (err) {
      setError(mensaje(err));
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="lg">
      <div className="lg-marca">
        <div className="lg-logo"><span>I</span> Inventra <b>AI</b></div>
        <h1>Gestión de recursos de formación</h1>
        <p>Inventario, préstamos, devoluciones y trazabilidad en un solo lugar.</p>
        <div className="lg-sena">SENA · Centro de Acopio y Ambientes de Formación</div>
      </div>

      <div className="lg-lado">
        <form className="lg-form" onSubmit={(e) => void enviar(e)}>
          <h2>Iniciar sesión</h2>
          <p className="lg-sub">Ingresa con tu correo institucional.</p>

          {error && <p role="alert" className="lg-error">{error}</p>}

          <label>
            Correo
            <input
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="usuario@correo.com"
              autoComplete="username"
              required
            />
          </label>

          <label>
            Contraseña
            <div className="lg-clave">
              <input
                type={ver ? 'text' : 'password'}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button type="button" className="lg-ver" onClick={() => setVer(!ver)}>
                {ver ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </label>

          <button className="lg-enviar" disabled={cargando}>
            {cargando ? 'Conectando…' : 'Ingresar'}
          </button>

          <div className="lg-demo">
            <p>Cuentas de prueba</p>
            <div>
              {DEMO.map(([nombre, mail]) => (
                <button key={mail} type="button" onClick={() => { setCorreo(mail); setClave(CLAVE_DEMO); }}>
                  {nombre}
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}