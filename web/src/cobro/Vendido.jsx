// Lo vendido en una jornada: los totales, prenda por prenda y agrupado.
import { useState } from 'react'
import { pesos } from '../servicios/precios.js'
import { medioDe, MEDIOS_COBRO, renglonesDe, resumenJornada } from '../servicios/cobro.js'
import Paginas, { usePaginas } from '../componentes/Paginas.jsx'
import { Vacio } from '../sistema/ui.jsx'
import Boleta from './Boleta.jsx'

const POR_PAGINA = 15
// eslint-disable-next-line react-refresh/only-export-components
export const hora = (f) => new Date(f).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })

const comoPago = (venta) => MEDIOS_COBRO.find((m) => m.id === medioDe(venta)).nombre

export function Totales({ jornada }) {
  const r = resumenJornada(jornada)
  return (
    <dl className="grid gap-x-8 gap-y-3 rounded-3xl bg-vino p-5 text-white sm:grid-cols-[1.4fr_1fr_1fr] sm:items-end sm:p-6">
      <div>
        <dt className="text-[15px] text-white/85">Total, {r.prendas} {r.prendas === 1 ? 'prenda' : 'prendas'}</dt>
        <dd className="text-4xl leading-tight font-extrabold tracking-tight tabular-nums">{pesos(r.total)}</dd>
      </div>
      <div className="flex justify-between gap-3 sm:block"><dt className="text-[15px] text-white/85">Efectivo</dt><dd className="text-xl font-semibold tabular-nums">{pesos(r.efectivo)}</dd></div>
      <div className="flex justify-between gap-3 sm:block"><dt className="text-[15px] text-white/85">Transferencia</dt><dd className="text-xl font-semibold tabular-nums">{pesos(r.transferencia)}</dd></div>
    </dl>
  )
}

export function ListaVendido({ jornada }) {
  const [boleta, setBoleta] = useState(null)
  const renglones = renglonesDe(jornada)
  const paginas = usePaginas(renglones, { clave: jornada.id, por: POR_PAGINA })

  if (!renglones.length) return <Vacio>Todavía no se vendió nada.</Vacio>
  return (
    <>
      <p className="mb-3 text-[15px] text-humo">Tocá una venta para ver su boleta.</p>
      <ul className="divide-y divide-linea overflow-hidden rounded-3xl border border-linea bg-white">
        {paginas.visibles.map(({ clave, prenda, cantidad, precio, venta }) => (
          <li key={clave}>
            <button type="button" onClick={() => setBoleta(venta.numero)} className="grid w-full grid-cols-[1fr_auto] gap-x-4 px-4 py-3.5 text-left hover:bg-polvo/50 focus-visible:-outline-offset-2 sm:px-6">
              <span className={`min-w-0 ${venta.anulada ? 'line-through' : ''}`}>
                <span className={`block text-base font-semibold break-words ${venta.anulada ? 'text-humo' : ''}`}>{prenda}</span>
                <span className="block text-sm text-humo">{cantidad > 1 && `${cantidad} x ${pesos(precio)}, `}{comoPago(venta)}</span>
              </span>
              <span className={`text-right text-base font-semibold tabular-nums ${venta.anulada ? 'text-humo line-through' : ''}`}>{pesos(cantidad * precio)}</span>
              <span className="mt-1 text-sm text-humo">Venta {venta.numero}, {hora(venta.fecha)}</span>
              <span className={`mt-1 text-right text-sm ${venta.anulada ? 'font-semibold text-labial' : 'underline underline-offset-4'}`}>{venta.anulada ? 'Anulada' : 'Ver boleta'}</span>
            </button>
          </li>
        ))}
      </ul>
      <Paginas {...paginas} de="productos" />
      {boleta && <Boleta numero={boleta} alCerrar={() => setBoleta(null)} />}
    </>
  )
}

export function PorProducto({ jornada }) {
  const { productos } = resumenJornada(jornada)
  const paginas = usePaginas(productos, { clave: jornada.id, por: POR_PAGINA })
  if (!productos.length) return <Vacio>No se vendió ninguna prenda.</Vacio>
  return (
    <>
      <ul className="divide-y divide-linea rounded-3xl border border-linea bg-white px-4 sm:px-6">
        {paginas.visibles.map((p) => (
          <li key={p.prenda} className="grid grid-cols-[3rem_1fr_auto] items-baseline gap-3 py-3 text-base">
            <span className="text-xl font-extrabold tabular-nums">{p.cantidad}</span>
            <span className="min-w-0 break-words">{p.prenda}</span>
            <span className="font-semibold tabular-nums">{pesos(p.total)}</span>
          </li>
        ))}
      </ul>
      <Paginas {...paginas} de="prendas distintas" />
    </>
  )
}
