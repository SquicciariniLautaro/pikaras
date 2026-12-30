import { useState } from 'react'
import { CATEGORIAS } from '../../datos/negocio.js'
import { CANALES } from '../../datos/locales.js'
import { etiquetaPromo, TIPOS_PROMO } from '../../servicios/promos.js'
import { borrarPromo, buscarPrenda, guardarPromo } from '../../servicios/reglas.js'
import Paginas, { usePaginas } from '../../componentes/Paginas.jsx'
import { useSistema } from '../sesion.jsx'
import { Campo, Lugar, Modal, Opciones, Titulo, Vacio } from '../ui.jsx'

const VACIA = { nombre: '', tipo: 'porcentaje', valor: '', alcance: { tipo: 'todo', id: '' }, canales: CANALES.map((c) => c.id), desde: '', hasta: '', codigo: '', maximoUsos: 0 }

const hoy = () => new Date().toLocaleDateString('sv-SE')

function estado(p) {
  if (!p.activa) return 'Pausada'
  if (p.hasta && p.hasta < hoy()) return 'Terminó'
  if (p.desde && p.desde > hoy()) return 'Todavía no empezó'
  if (p.maximoUsos && p.usos >= p.maximoUsos) return 'Se agotó'
  return 'Activa'
}

const fecha = (f) => f.split('-').reverse().slice(0, 2).join('/')

export default function Promos() {
  const { base, ejecutar } = useSistema()
  const [editando, setEditando] = useState(null)
  const paginas = usePaginas(base.promos)
  const alcance = (p) => (p.alcance.tipo === 'todo' ? 'Toda la ropa' : p.alcance.tipo === 'categoria' ? CATEGORIAS.find((c) => c.id === p.alcance.id)?.nombre : buscarPrenda(base, p.alcance.id).nombre)

  return (
    <>
      <Titulo detalle="No se suman entre sí: si valen dos, se aplica la que más le conviene a la clienta."
        derecha={<button type="button" className="boton" onClick={() => setEditando(VACIA)}>Crear promo</button>}>Promos y descuentos</Titulo>
      {base.promos.length === 0 && <Vacio>No hay promos. Creá la primera.</Vacio>}
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {paginas.visibles.map((p) => {
          const e = estado(p)
          return (
            <li key={p.id} className={`flex flex-col rounded-3xl border border-linea bg-white p-5 ${e === 'Activa' ? '' : 'opacity-70'}`}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-4xl leading-none font-extrabold tracking-tight">{etiquetaPromo(p)}</p>
                <span className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${e === 'Activa' ? 'bg-emerald-100 text-emerald-900' : 'bg-neutral-200'}`}>{e}</span>
              </div>
              <p className="mt-3 font-semibold">{p.nombre}</p>
              <p className="text-sm text-humo">{alcance(p)}{p.desde && `, desde el ${fecha(p.desde)}`}{p.hasta && `, hasta el ${fecha(p.hasta)}`}</p>
              {p.codigo && <p className="mt-2 text-sm">Con el cupón <strong className="rounded-md bg-polvo px-2 py-0.5 font-semibold">{p.codigo}</strong></p>}
              <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[13px]">{p.canales.map((c) => <Lugar key={c} id={c} />)}</p>
              <p className="mt-3 text-[13px] text-humo">Se usó {p.usos} {p.usos === 1 ? 'vez' : 'veces'}{p.maximoUsos ? ` de ${p.maximoUsos}` : ''}</p>
              <p className="mt-auto flex gap-4 pt-4 text-[13px] font-medium">
                <button type="button" className="underline underline-offset-4" onClick={() => setEditando(p)}>Editar</button>
                <button type="button" className="underline underline-offset-4" onClick={() => ejecutar(guardarPromo, { promo: { ...p, activa: !p.activa } }, p.activa ? 'Pausada.' : 'Activada.')}>{p.activa ? 'Pausar' : 'Activar'}</button>
                <button type="button" className="text-labial underline underline-offset-4" onClick={() => { if (confirm(`¿Borrar "${p.nombre}"?`)) ejecutar(borrarPromo, { id: p.id }, 'Borrada.') }}>Borrar</button>
              </p>
            </li>
          )
        })}
      </ul>
      <Paginas {...paginas} de="promos" />
      {editando && <Editar inicial={editando} alCerrar={() => setEditando(null)} />}
    </>
  )
}

function Editar({ inicial, alCerrar }) {
  const { base, ejecutar } = useSistema()
  const [d, setD] = useState(inicial)
  const poner = (campo) => (e) => setD({ ...d, [campo]: e?.target ? e.target.value : e })
  function guardar(e) {
    e.preventDefault()
    const promo = { ...d, valor: Number(d.valor) || 0, maximoUsos: Number(d.maximoUsos) || 0, codigo: d.codigo.trim().toUpperCase() }
    if (ejecutar(guardarPromo, { promo }, 'Promo guardada. Ya vale.').ok) alCerrar()
  }
  return (
    <Modal titulo={d.id ? 'Editar promo' : 'Crear promo'} alCerrar={alCerrar}>
      <form onSubmit={guardar} className="space-y-5">
        <Campo etiqueta="Nombre"><input className="campo" value={d.nombre} onChange={poner('nombre')} placeholder="Semana de vestidos" /></Campo>
        <div><p className="etiqueta-campo">Tipo</p><Opciones etiqueta="Tipo" valor={d.tipo} alCambiar={poner('tipo')} opciones={Object.entries(TIPOS_PROMO).map(([id, t]) => ({ id, nombre: t.nombre }))} /></div>
        {TIPOS_PROMO[d.tipo].pideValor && <Campo etiqueta={d.tipo === 'segunda' ? 'Descuento en la segunda (%)' : 'Descuento (%)'}><input className="campo w-32" type="number" min="1" max="90" value={d.valor} onChange={poner('valor')} /></Campo>}
        <div>
          <p className="etiqueta-campo">¿En qué ropa?</p>
          <Opciones etiqueta="Alcance" valor={d.alcance.tipo} alCambiar={(tipo) => setD({ ...d, alcance: { tipo, id: tipo === 'categoria' ? CATEGORIAS[0].id : tipo === 'prenda' ? base.prendas[0].id : '' } })} opciones={[{ id: 'todo', nombre: 'Toda' }, { id: 'categoria', nombre: 'Una categoría' }, { id: 'prenda', nombre: 'Una prenda' }]} />
          {d.alcance.tipo !== 'todo' && (
            <select className="campo mt-3" aria-label="Cuál" value={d.alcance.id} onChange={(e) => setD({ ...d, alcance: { ...d.alcance, id: e.target.value } })}>
              {(d.alcance.tipo === 'categoria' ? CATEGORIAS : base.prendas).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
            </select>
          )}
        </div>
        <fieldset>
          <legend className="etiqueta-campo">¿Dónde vale?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {CANALES.map((c) => (
              <label key={c.id} className="flex items-center gap-2.5 text-sm"><input type="checkbox" className="size-4 accent-black" checked={d.canales.includes(c.id)} onChange={(e) => setD({ ...d, canales: e.target.checked ? [...d.canales, c.id] : d.canales.filter((x) => x !== c.id) })} /><Lugar id={c.id} /></label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Desde (opcional)"><input className="campo" type="date" value={d.desde} onChange={poner('desde')} /></Campo>
          <Campo etiqueta="Hasta (opcional)"><input className="campo" type="date" value={d.hasta} onChange={poner('hasta')} /></Campo>
          <Campo etiqueta="Cupón (opcional)" ayuda="Vacío: se aplica sola."><input className="campo uppercase" value={d.codigo} onChange={poner('codigo')} /></Campo>
          <Campo etiqueta="Máximo de usos" ayuda="0: sin límite."><input className="campo" type="number" min="0" value={d.maximoUsos} onChange={poner('maximoUsos')} /></Campo>
        </div>
        <button type="submit" className="boton w-full">Guardar promo</button>
      </form>
    </Modal>
  )
}
