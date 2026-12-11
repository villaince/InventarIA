import { useState } from 'react';
import type { FormEvent } from 'react';
import Aviso from '../../components/Aviso';
import type { Mensaje } from '../../components/Aviso';
import Tabla from '../../components/Tabla';
import { columnas } from '../../components/Operaciones';
import { useAuth } from '../../context/AuthContext';
import { useDatos, useEnviar } from '../../hooks/useDatos';
import { textoError } from '../../services/errores';

type ElementoInventario = {
  elemento_id: number;
  codigo: string;
  nombre: string;
  categoria_id: number;
  descripcion: string | null;
  stock_minimo: number;
  puede_editar: boolean;
};

// Devuelve el texto del campo o undefined si está vacío
function opcional(f: FormData, clave: string) {
  const v = String(f.get(clave) ?? '').trim();
  return v === '' ? undefined : v;
}

export default function Inventario() {
  const { sesion } = useAuth();
  const enviar = useEnviar();
  const [filtro, setFiltro] = useState('');
  const elementos = useDatos<ElementoInventario[]>('/elementos' + filtro);
  const categorias = useDatos<any[]>('/categorias');
  const ubicaciones = useDatos<any[]>('/ubicaciones');
  const [panel, setPanel] = useState<'' | 'elemento' | 'ingreso'>('');
  const [edicion, setEdicion] = useState<ElementoInventario | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [idIngreso, setIdIngreso] = useState('');
  const [msg, setMsg] = useState<Mensaje>({ tipo: 'ok', texto: '' });

  async function guardarElemento(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (guardando) return;
    const form = e.currentTarget;
    const f = new FormData(form);
    const cuerpo: Record<string, unknown> = {
      codigo: String(f.get('codigo')).trim(),
      nombre: String(f.get('nombre')).trim(),
      categoria_id: Number(f.get('categoria_id')),
      stock_minimo: Number(f.get('stock_minimo') || 0),
      descripcion: opcional(f, 'descripcion') ?? null,
    };
    setGuardando(true);
    try {
      if (edicion) {
        await enviar(`/elementos/${edicion.elemento_id}`, 'PUT', cuerpo);
        setMsg({ tipo: 'ok', texto: 'Elemento actualizado.' });
        setEdicion(null);
        setPanel('');
        await elementos.recargar();
        return;
      }
      const v = await enviar('/elementos', 'POST', {
        ...cuerpo,
        tipo: f.get('tipo'),
        unidad_medida: String(f.get('unidad_medida')).trim(),
      });
      const nuevo = v?.id ?? v?.elemento_id;
      setIdIngreso(nuevo ? String(nuevo) : '');
      setMsg({ tipo: 'ok', texto: 'Elemento creado' + (nuevo ? ` · ID ${nuevo}` : '') + '. Ahora registra su ingreso.' });
      form.reset();
      setPanel('ingreso'); // pasa directo al ingreso con el ID ya puesto
      await elementos.recargar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: textoError(err) });
    } finally {
      setGuardando(false);
    }
  }

  async function registrarIngreso(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const cuerpo: Record<string, unknown> = {
      elemento_id: Number(idIngreso),
      ubicacion_id: Number(f.get('ubicacion_id')),
      procedencia: String(f.get('procedencia')).trim(),
    };
    // Consumible usa cantidad, retornable usa código individual
    const cantidad = opcional(f, 'cantidad');
    if (cantidad) cuerpo.cantidad = Number(cantidad);
    const codigo = opcional(f, 'codigo_inventario');
    if (codigo) cuerpo.codigo_inventario = codigo;
    const serial = opcional(f, 'numero_serial');
    if (serial) cuerpo.numero_serial = serial;
    try {
      await enviar('/movimientos/ingresos', 'POST', cuerpo);
      setMsg({ tipo: 'ok', texto: 'Ingreso registrado.' });
      form.reset();
      await elementos.recargar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: textoError(err) });
    }
  }

  return (
    <>
      <div className="pn-titulo">
        <h1>Inventario</h1>
      </div>
      <p className="pn-sub">Consulta existencias, registra elementos nuevos y sus ingresos.</p>

      <form className="pn-caja" onSubmit={(e) => {
        e.preventDefault();
        const params = new URLSearchParams();
        for (const [campo, valor] of new FormData(e.currentTarget)) {
          if (String(valor).trim()) params.set(campo, String(valor).trim());
        }
        setFiltro(params.size ? '?' + params : '');
      }}>
        <Aviso tipo="error" texto={categorias.error || ubicaciones.error} />
        <div className="pn-campos">
          <label>Nombre o código<input type="search" name="nombre" /></label>
          <label>Categoría<select name="categoria_id">
            <option value="">Todas</option>
            {(categorias.datos ?? []).map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select></label>
          <label>Ubicación<select name="ubicacion_id">
            <option value="">Todas</option>
            {(ubicaciones.datos ?? []).map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}
          </select></label>
        </div>
        <div className="pn-acciones pn-filtro-botones">
          <button className="pn-sec">Buscar</button>
          <button type="button" className="pn-sec" onClick={() => void elementos.recargar()}>Actualizar</button>
        </div>
      </form>
      <div className="pn-acciones">
        <button disabled={guardando} onClick={() => {
          setPanel(panel === 'elemento' && !edicion ? '' : 'elemento');
          setEdicion(null);
        }}>Nuevo elemento</button>
        <button disabled={guardando} onClick={() => {
          setPanel(panel === 'ingreso' ? '' : 'ingreso');
          setEdicion(null);
        }}>Registrar ingreso</button>
      </div>

      <Aviso {...msg} />

      {panel === 'elemento' && (
        <form id="formulario-elemento" key={edicion?.elemento_id ?? 'nuevo'} className="pn-caja" onSubmit={(e) => void guardarElemento(e)}>
          <h2>{edicion ? 'Editar elemento' : 'Nuevo elemento'}</h2>
          <div className="pn-campos">
            <label>Código<input name="codigo" defaultValue={edicion?.codigo} maxLength={50} required /></label>
            <label>Nombre<input name="nombre" defaultValue={edicion?.nombre} maxLength={150} required /></label>
            <label>
              Categoría
              <select name="categoria_id" defaultValue={edicion?.categoria_id} required>
                {(categorias.datos ?? []).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </label>
            {!edicion && <><label>
              Tipo
              <select name="tipo" required>
                <option value="CONSUMIBLE">CONSUMIBLE</option>
                <option value="RETORNABLE">RETORNABLE</option>
              </select>
            </label>
            <label>Unidad de medida<input name="unidad_medida" placeholder="unidad, caja, metro…" required /></label></>}
            <label>Stock mínimo<input name="stock_minimo" type="number" min="0" step="0.01" defaultValue={edicion?.stock_minimo ?? 0} /></label>
          </div>
          <label style={{ marginBottom: 14 }}>Descripción (opcional)<textarea name="descripcion" rows={2} defaultValue={edicion?.descripcion ?? ''} /></label>
          <div className="pn-acciones">
            <button disabled={guardando}>{edicion ? 'Guardar cambios' : 'Crear elemento'}</button>
            {edicion && <button type="button" className="pn-sec" disabled={guardando}
              onClick={() => { setPanel(''); setEdicion(null); }}>Cancelar</button>}
          </div>
        </form>
      )}

      {panel === 'ingreso' && (
        <form className="pn-caja" onSubmit={(e) => void registrarIngreso(e)}>
          <h2>Registrar ingreso</h2>
          <p className="pn-nota">Consumible: llena la cantidad. Retornable: llena el código individual (y el serial si tiene).</p>
          <div className="pn-campos">
            <label>
              ID del elemento
              <input type="number" min="1" value={idIngreso} onChange={(e) => setIdIngreso(e.target.value)} required />
            </label>
            <label>
              Ubicación
              <select name="ubicacion_id" required>
                {(ubicaciones.datos ?? []).map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
              </select>
            </label>
            <label>Procedencia<input name="procedencia" required /></label>
            <label>Cantidad<input name="cantidad" type="number" min="0" step="any" /></label>
            <label>Código individual<input name="codigo_inventario" /></label>
            <label>Serial<input name="numero_serial" /></label>
          </div>
          <button>Registrar ingreso</button>
        </form>
      )}

      <div className="pn-caja">
        <Aviso tipo="error" texto={elementos.error} />
        <p className="pn-nota">{sesion?.usuario.rol === 'ADMINISTRADOR'
          ? 'Puedes editar tus elementos y las referencias sin un creador registrado.'
          : 'Puedes editar los elementos que creaste con esta cuenta.'}</p>
        {elementos.cargando ? <p className="pn-vacio">Cargando…</p> : <Tabla filas={elementos.datos ?? []} columnas={[
          { titulo: 'Acción', render: (fila: ElementoInventario) => fila.puede_editar
            ? <button type="button" className="pn-sec pn-peq" disabled={guardando} onClick={() => {
              setMsg({ tipo: 'ok', texto: '' });
              setEdicion(fila);
              setPanel('elemento');
              requestAnimationFrame(() => document.querySelector<HTMLInputElement>('#formulario-elemento input')?.focus());
            }}>Editar</button>
            : 'Solo consulta' },
          ...columnas(['ID', 'elemento_id'], ['Código', 'codigo'], ['Nombre', 'nombre'], ['Categoría', 'categoria'],
            ['Tipo', 'tipo'], ['Unidad', 'unidad_medida'], ['Ubicación', 'ubicacion'], ['Total', 'cantidad_total'],
            ['Disponible', 'cantidad_disponible'], ['Prestadas', 'cantidad_prestada'], ['Dañadas', 'cantidad_danada'],
            ['Perdidas', 'cantidad_perdida'], ['Bajas', 'cantidad_baja'], ['Stock mínimo', 'stock_minimo']),
        ]} />}
      </div>
    </>
  );
}
