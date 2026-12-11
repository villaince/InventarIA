import { useState } from 'react';
import type { FormEvent } from 'react';
import Aviso from '../../components/Aviso';
import type { Mensaje } from '../../components/Aviso';
import Tabla from '../../components/Tabla';
import type { Columna } from '../../components/Tabla';
import { useAuth } from '../../context/AuthContext';
import { useDatos, useEnviar } from '../../hooks/useDatos';
import { textoError } from '../../services/errores';

export default function Usuarios() {
  const { sesion } = useAuth();
  const enviar = useEnviar();
  const usuarios = useDatos<any[]>('/usuarios?limite=200');
  const roles = useDatos<any[]>('/roles');
  const [verForm, setVerForm] = useState(false);
  const [msg, setMsg] = useState<Mensaje>({ tipo: 'ok', texto: '' });

  async function crear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await enviar('/usuarios', 'POST', {
        nombre: String(f.get('nombre')).trim(),
        tipo_documento: f.get('tipo_documento'),
        numero_documento: String(f.get('numero_documento')).trim(),
        correo: String(f.get('correo')).trim().toLowerCase(),
        contrasena: f.get('contrasena'),
        rol_id: Number(f.get('rol_id')),
      });
      setMsg({ tipo: 'ok', texto: 'Usuario creado.' });
      form.reset();
      setVerForm(false);
      await usuarios.recargar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: textoError(err) });
    }
  }

  // El backend solo permite cambiar "activo" (no se borra, para no perder historial)
  async function cambiarEstado(u: any) {
    try {
      await enviar(`/usuarios/${u.id}`, 'PATCH', { activo: !u.activo });
      setMsg({ tipo: 'ok', texto: `${u.nombre}: ${u.activo ? 'desactivado' : 'activado'}.` });
      await usuarios.recargar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: textoError(err) });
    }
  }

  const columnas: Columna[] = [
    { titulo: 'ID', render: (u) => u.id },
    { titulo: 'Nombre', render: (u) => u.nombre },
    { titulo: 'Documento', render: (u) => `${u.tipo_documento ?? ''} ${u.numero_documento ?? ''}`.trim() || '—' },
    { titulo: 'Correo', render: (u) => u.correo },
    { titulo: 'Rol', render: (u) => u.rol ?? u.rol_nombre ?? u.rol_id ?? '—' },
    {
      titulo: 'Estado',
      render: (u) => <span className={u.activo ? 'pn-tag ok' : 'pn-tag off'}>{u.activo ? 'Activo' : 'Inactivo'}</span>,
    },
    {
      titulo: 'Acción',
      render: (u) => (
        <button
          className="pn-sec pn-peq"
          // el admin no se puede desactivar a sí mismo
          disabled={u.id === sesion?.usuario.id}
          onClick={() => void cambiarEstado(u)}
        >
          {u.activo ? 'Desactivar' : 'Activar'}
        </button>
      ),
    },
  ];

  return (
    <>
      <div className="pn-titulo">
        <h1>Usuarios</h1>
        <button onClick={() => setVerForm(!verForm)}>{verForm ? 'Cancelar' : 'Nuevo usuario'}</button>
      </div>
      <p className="pn-sub">Crea usuarios y controla quién puede entrar al sistema.</p>

      <Aviso {...msg} />

      {verForm && (
        <form className="pn-caja" onSubmit={(e) => void crear(e)}>
          <h2>Nuevo usuario</h2>
          <div className="pn-campos">
            <label>Nombre<input name="nombre" required /></label>
            <label>
              Tipo de documento
              <select name="tipo_documento" required>
                <option value="CC">CC</option>
                <option value="CE">CE</option>
                <option value="TI">TI</option>
                <option value="PP">PP</option>
              </select>
            </label>
            <label>Número de documento<input name="numero_documento" required /></label>
            <label>Correo<input name="correo" type="email" required /></label>
            <label>Contraseña<input name="contrasena" type="password" autoComplete="new-password" required /></label>
            <label>
              Rol
              <select name="rol_id" required>
                {(roles.datos ?? []).map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
            </label>
          </div>
          <button>Crear usuario</button>
        </form>
      )}

      <div className="pn-caja">
        <Aviso tipo="error" texto={usuarios.error} />
        {usuarios.cargando ? <p className="pn-vacio">Cargando…</p> : <Tabla filas={usuarios.datos ?? []} columnas={columnas} />}
      </div>
    </>
  );
}