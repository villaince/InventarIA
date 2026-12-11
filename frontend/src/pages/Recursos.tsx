import { useState } from 'react';
import { Cabecera, columnas, Resultados, useUbicaciones } from '../components/Operaciones';
import Aviso from '../components/Aviso';
import { useDatos } from '../hooks/useDatos';

export default function Recursos() {
  const [filtro, setFiltro] = useState('');
  const categorias = useDatos<{ id: number; nombre: string }[]>('/categorias');
  const ubicaciones = useUbicaciones();
  const inventario = useDatos<unknown[]>('/elementos' + filtro);

  return <>
    <Cabecera titulo="Inventario" descripcion="Consulta las existencias y la disponibilidad por ubicación." />
    <section className="pn-caja">
      <Aviso tipo="error" texto={categorias.error || ubicaciones.error} />
      <form onSubmit={e => {
        e.preventDefault();
        const params = new URLSearchParams();
        for (const [clave, valor] of new FormData(e.currentTarget)) {
          if (String(valor).trim()) params.set(clave, String(valor).trim());
        }
        setFiltro('?' + params);
      }}>
        <div className="pn-campos">
          <label>Nombre o código<input name="nombre" type="search" /></label>
          <label>Categoría<select name="categoria_id"><option value="">Todas</option>
            {categorias.datos?.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select></label>
          <label>Ubicación<select name="ubicacion_id"><option value="">Todas</option>
            {ubicaciones.opciones.map(u => <option key={u.id} value={u.id}>{u.texto}</option>)}
          </select></label>
        </div>
        <button>Buscar</button>
      </form>
    </section>
    <section className="pn-caja"><Resultados consulta={inventario} columnas={columnas(
      ['Código', 'codigo'], ['Elemento', 'nombre'], ['Categoría', 'categoria'], ['Tipo', 'tipo'],
      ['Ubicación', 'ubicacion'], ['Disponible', 'cantidad_disponible'], ['Medida', 'unidad_medida'],
    )} /></section>
  </>;
}
