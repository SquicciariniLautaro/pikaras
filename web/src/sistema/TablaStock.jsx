// Existencias por talle en cada lugar. En la Casa Central se puede tocar un numero
// para corregirlo; en los locales es solo para mirar.
import { useState } from 'react'
import { CATEGORIAS } from '../datos/negocio.js'
import { UBICACIONES } from '../datos/locales.js'
import { existencia } from '../servicios/reglas.js'
import Paginas, { usePaginas } from '../componentes/Paginas.jsx'
import { useSistema } from './sesion.jsx'
import { Lugar, MiniPrenda, Vacio } from './ui.jsx'

export default function TablaStock({ alContar, acciones }) {
  const { base, localId } = useSistema()
  const [buscado, setBuscado] = useState('')
  const [categoria, setCategoria] = useState('')
  // Cada local se ve primero a si mismo.
  const lugares = [...UBICACIONES].sort((a, z) => (z.id === localId) - (a.id === localId))
  const lista = base.prendas.filter((p) => (!categoria || p.categoria === categoria) && `${p.nombre} ${p.codigo}`.toLowerCase().includes(buscado.trim().toLowerCase()))
  const paginas = usePaginas(lista, { clave: categoria + buscado })

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="campo max-w-xs min-w-0 flex-1" type="search" value={buscado} onChange={(e) => setBuscado(e.target.value)} aria-label="Buscar prenda" placeholder="Buscar por nombre o código" />
        <select className="campo w-auto" value={categoria} onChange={(e) => setCategoria(e.target.value)} aria-label="Categoría">
          <option value="">Todas</option>
          {CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </div>
      {lista.length === 0 && <Vacio>No hay prendas con ese nombre.</Vacio>}
      <ul className="grid gap-3 xl:grid-cols-2">
        {paginas.visibles.map((p) => (
          <li key={p.id} className="rounded-2xl border border-linea bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <MiniPrenda prenda={p}>{p.color.nombre}, cód. {p.codigo}</MiniPrenda>
              {acciones?.(p)}
            </div>
            <table className="mt-3 w-full table-fixed text-center text-sm">
              <thead>
                <tr className="text-[12px] text-humo">
                  <th scope="col" className="w-[108px] py-1 text-left font-medium">Talle</th>
                  {p.talles.map((t) => <th key={t} scope="col" className="font-medium">{t}</th>)}
                </tr>
              </thead>
              <tbody>
                {lugares.map((u) => (
                  <tr key={u.id} className={`border-t border-linea ${u.id === localId ? 'bg-polvo/60 font-semibold' : ''}`}>
                    <th scope="row" className="py-1 text-left text-[13px] font-medium"><Lugar id={u.id} /></th>
                    {p.talles.map((t) => {
                      const { disponible, apartado } = existencia(base, u.id, p.id, t)
                      const numero = (
                        <>
                          <span className={disponible === 0 ? 'text-neutral-400' : ''}>{disponible}</span>
                          {apartado > 0 && <span className="ml-1 text-[11px] font-normal text-vino" title={`${apartado} apartadas para un pedido`}>+{apartado} ap.</span>}
                        </>
                      )
                      return (
                        <td key={t}>
                          {alContar ? (
                            <button type="button" className="min-h-9 w-full rounded-lg hover:bg-polvo" aria-label={`${p.nombre} talle ${t} en ${u.nombre}: ${disponible}. Corregir`}
                              onClick={() => alContar({ prenda: p, talle: t, ubicacionId: u.id, disponible })}>{numero}</button>
                          ) : <span className="inline-block py-1.5">{numero}</span>}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </li>
        ))}
      </ul>
      <Paginas {...paginas} de="prendas" />
    </>
  )
}
