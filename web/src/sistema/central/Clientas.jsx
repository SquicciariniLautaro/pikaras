import { useState } from 'react'
import { cuando } from '../../servicios/fechas.js'
import { pesos, telefonoWhatsApp } from '../../servicios/precios.js'
import { IconoWhatsApp } from '../../componentes/Iconos.jsx'
import Paginas, { usePaginas } from '../../componentes/Paginas.jsx'
import { useSistema } from '../sesion.jsx'
import { Titulo, Vacio } from '../ui.jsx'

export default function Clientas() {
  const { base } = useSistema()
  const [buscado, setBuscado] = useState('')
  const lista = base.clientas
    .map((c) => {
      const compras = base.pedidos.filter((p) => p.clientaId === c.id && !['pendiente', 'cancelado'].includes(p.estado))
      return { ...c, compras: compras.length, gastado: compras.reduce((s, p) => s + p.cuentas.total, 0), ultima: compras[0]?.fecha }
    })
    .filter((c) => `${c.nombre} ${c.email} ${c.telefono}`.toLowerCase().includes(buscado.trim().toLowerCase()))
    .sort((a, z) => z.gastado - a.gastado)
  const paginas = usePaginas(lista, { clave: buscado })

  return (
    <>
      <Titulo detalle="Las que tienen cuenta en la tienda online. Las contraseñas no las puede ver nadie, tampoco vos.">Clientas</Titulo>
      <input className="campo mb-4 max-w-md" type="search" value={buscado} onChange={(e) => setBuscado(e.target.value)} aria-label="Buscar clienta" placeholder="Nombre, correo o teléfono" />
      {lista.length === 0 ? <Vacio>No hay clientas con ese dato.</Vacio> : (<>
        <ul className="divide-y divide-linea rounded-2xl border border-linea bg-white">
          {paginas.visibles.map((c) => (
            <li key={c.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-3.5 text-sm sm:grid-cols-[1fr_auto_auto] sm:gap-x-6">
              <span className="min-w-0"><span className="font-semibold">{c.nombre}</span><span className="block text-[13px] break-words text-humo">{c.email}</span></span>
              <span className="col-start-1 text-[13px] sm:col-start-2 sm:text-right sm:text-sm">{c.compras ? <><span className="font-medium">{pesos(c.gastado)}</span> <span className="text-[13px] text-humo sm:block">{c.compras} {c.compras === 1 ? 'compra' : 'compras'}, {cuando(c.ultima)}</span></> : <span className="text-humo">Sin compras</span>}</span>
              <a href={`https://wa.me/${telefonoWhatsApp(c.telefono)}`} target="_blank" rel="noreferrer" className="col-start-2 row-span-2 row-start-1 grid size-11 place-items-center rounded-full bg-emerald-100 text-emerald-900 hover:bg-emerald-200 sm:col-start-3 sm:row-span-1" aria-label={`Escribirle a ${c.nombre}`}><IconoWhatsApp /></a>
            </li>
          ))}
        </ul>
        <Paginas {...paginas} de="clientas" />
      </>)}
    </>
  )
}
