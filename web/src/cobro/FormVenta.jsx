// Anotar una venta: que prenda, cuantas, a cuanto y como paga.
import { useRef, useState } from 'react'
import { hacerCobro, useCobro } from '../estado/cobro.js'
import { pesos } from '../servicios/precios.js'
import { cobrarVenta, MEDIOS_COBRO, prendasUsadas, totalDe } from '../servicios/cobro.js'
import { IconoAviso, IconoCerrar, IconoCheck, IconoMas } from '../componentes/Iconos.jsx'
import { Campo, Monto } from '../sistema/ui.jsx'

let clave = 0
const renglonVacio = () => ({ clave: ++clave, prenda: '', cantidad: '1', precio: '' })

export default function FormVenta({ alVerBoleta }) {
  const base = useCobro()
  const [renglones, setRenglones] = useState(() => [renglonVacio()])
  const [medio, setMedio] = useState(null)
  const [efectivo, setEfectivo] = useState('')
  const [ultima, setUltima] = useState(null)
  const [error, setError] = useState(null)
  const formulario = useRef(null)

  const items = renglones.map((r) => ({ prenda: r.prenda, cantidad: Number(r.cantidad), precio: Number(r.precio) }))
  const total = totalDe(items)
  const cambiar = (r, cambios) => setRenglones(renglones.map((x) => (x === r ? { ...x, ...cambios } : x)))

  function cobrar(e) {
    e.preventDefault()
    // Un renglon que quedo en blanco no molesta: se ignora.
    const anotados = items.filter((i) => i.prenda.trim() || i.precio)
    const r = hacerCobro(cobrarVenta, { items: anotados, medio, efectivo: Number(efectivo) })
    if (!r.ok) return setError(r.error)
    setError(null)
    setUltima(r)
    setRenglones([renglonVacio()])
    setMedio(null)
    setEfectivo('')
    // Listo para la proxima, sin tener que tocar nada.
    requestAnimationFrame(() => formulario.current?.querySelector('input')?.focus())
  }

  return (
    <form ref={formulario} onSubmit={cobrar} onInput={() => setError(null)} autoComplete="off" className="rounded-3xl border border-linea bg-white p-4 sm:p-6">
      <h1 className="text-2xl font-extrabold tracking-tight">Nueva venta</h1>
      {ultima && (
        <p key={ultima.numero} role="status" className="mt-3 flex animate-entrar flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-emerald-100 px-4 py-3 text-[15px] text-emerald-950">
          <IconoCheck className="size-5 shrink-0" />
          <span>Venta {ultima.numero} cobrada: <strong className="font-semibold">{pesos(ultima.total)}</strong></span>
          <button type="button" onClick={() => alVerBoleta(ultima.numero)} className="font-semibold underline underline-offset-4">Ver boleta</button>
        </p>
      )}

      <datalist id="prendas-usadas">{prendasUsadas(base).map((p) => <option key={p} value={p} />)}</datalist>
      <ul className="mt-4 space-y-4">
        {renglones.map((r, n) => (
          <li key={r.clave} className={`grid items-end gap-3 ${renglones.length > 1 ? 'grid-cols-[5rem_1fr_auto] sm:grid-cols-[1fr_5rem_11rem_auto]' : 'grid-cols-[5rem_1fr] sm:grid-cols-[1fr_5rem_11rem]'} ${n ? 'border-t border-linea pt-4' : ''}`}>
            <Campo etiqueta="Prenda" className="max-sm:col-span-full">
              <input className="campo text-lg" list="prendas-usadas" maxLength={60} value={r.prenda} onChange={(e) => cambiar(r, { prenda: e.target.value })} placeholder="Pantalón azul" />
            </Campo>
            <Campo etiqueta="Cantidad">
              <input className="campo px-2 text-center text-lg" inputMode="numeric" value={r.cantidad} onFocus={(e) => e.target.select()} onChange={(e) => cambiar(r, { cantidad: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
            </Campo>
            <Campo etiqueta="Precio de cada una"><Monto valor={r.precio} alCambiar={(precio) => cambiar(r, { precio })} className="text-lg" maxLength={12} /></Campo>
            {renglones.length > 1 && (
              <button type="button" className="mb-1 grid size-11 place-items-center rounded-full hover:bg-polvo" aria-label={`Sacar ${r.prenda || 'esta prenda'}`} onClick={() => { setRenglones(renglones.filter((x) => x !== r)); setError(null) }}><IconoCerrar /></button>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="mt-3 inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold underline-offset-4 hover:underline" onClick={() => setRenglones([...renglones, renglonVacio()])}>
        <IconoMas className="size-5" /> Agregar otra prenda
      </button>

      <fieldset className="mt-4 border-t border-linea pt-4">
        <legend className="sr-only">¿Cómo paga?</legend>
        <p className="etiqueta-campo" aria-hidden="true">¿Cómo paga?</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {MEDIOS_COBRO.map((m) => (
            <button key={m.id} type="button" aria-pressed={medio === m.id} onClick={() => { setMedio(m.id); setError(null) }}
              className={`min-h-13 rounded-2xl max-sm:last:col-span-2 border px-3 text-base font-semibold transition-colors ${medio === m.id ? 'border-tinta bg-tinta text-white' : 'border-neutral-300 bg-white hover:border-tinta'}`}>{m.nombre}</button>
          ))}
        </div>
        {medio === 'combinado' && (
          <div className="mt-4 grid grid-cols-2 items-end gap-3">
            <Campo etiqueta="En efectivo"><Monto valor={efectivo} alCambiar={setEfectivo} className="text-lg" maxLength={12} /></Campo>
            <div>
              <p className="etiqueta-campo">Por transferencia</p>
              <p className="rounded-xl bg-polvo px-4 py-3 text-lg font-semibold tabular-nums">{pesos(Math.max(0, total - Number(efectivo)))}</p>
            </div>
          </div>
        )}
      </fieldset>

      {/* Aca y no en el cartel de abajo, que en el celular taparia el boton. */}
      {error && <p role="alert" className="mt-4 flex items-center gap-3 rounded-2xl bg-rose-100 px-4 py-3 text-[15px] font-medium text-vino"><IconoAviso className="size-5 shrink-0" /> {error}</p>}
      <div className="mt-5 grid items-center gap-4 sm:grid-cols-[1fr_auto]">
        <p className="text-humo">Total <strong className="ml-1 text-4xl font-extrabold tracking-tight text-tinta tabular-nums">{pesos(total)}</strong></p>
        <button type="submit" className="boton px-12 py-4 text-lg">Cobrar</button>
      </div>
    </form>
  )
}
