// La boleta de una venta, en pantalla, al tocarla en la lista. No es factura.
import { buscarVenta, jornadaAbierta, anularVenta } from '../servicios/cobro.js'
import { hacerCobro, useCobro } from '../estado/cobro.js'
import { pesos } from '../servicios/precios.js'
import { NEGOCIO } from '../datos/negocio.js'
import { avisar } from '../sistema/avisos.js'
import { Modal } from '../sistema/ui.jsx'

const fechaLarga = (f) => new Date(f).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })

function Fila({ a, b, className = '' }) {
  return <div className={`flex justify-between gap-4 ${className}`}><span className="min-w-0 break-words">{a}</span><span className="shrink-0 tabular-nums">{b}</span></div>
}

export default function Boleta({ numero, alCerrar }) {
  const base = useCobro()
  const venta = buscarVenta(base, numero)
  if (!venta) return null
  const sePuedeAnular = !venta.anulada && jornadaAbierta(base)?.ventas.some((v) => v.numero === numero)

  function anular() {
    if (!confirm(`¿Anular la venta ${numero}, de ${pesos(venta.total)}?`)) return
    const r = hacerCobro(anularVenta, { numero })
    avisar(r.ok ? `Venta ${numero} anulada.` : r.error, r.ok ? 'ok' : 'error')
    if (r.ok) alCerrar()
  }

  return (
    <Modal titulo={`Boleta ${numero}`} alCerrar={alCerrar} ancho="max-w-md">
      <article className="rounded-2xl border border-linea p-5 text-[15px]">
        <header className="border-b border-dashed border-neutral-400 pb-4 text-center">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Pikaras" className="mx-auto h-12 w-auto" />
          <p className="mt-2 text-sm text-humo">{NEGOCIO.direccion}</p>
        </header>
        <div className="space-y-1 border-b border-dashed border-neutral-400 py-4">
          <Fila a="Boleta" b={numero} />
          <Fila a="Fecha" b={fechaLarga(venta.fecha)} />
          {venta.anulada && <p className="pt-2 text-center text-lg font-extrabold text-labial">ANULADA</p>}
        </div>
        <ul className="space-y-3 border-b border-dashed border-neutral-400 py-4">
          {venta.items.map((i, n) => (
            <li key={n}>
              <Fila a={i.prenda} b={pesos(i.cantidad * i.precio)} className="font-semibold" />
              <p className="text-sm text-humo">{i.cantidad} x {pesos(i.precio)}</p>
            </li>
          ))}
        </ul>
        <div className="space-y-1 py-4">
          <Fila a="Total" b={pesos(venta.total)} className="mb-2 text-2xl font-extrabold tracking-tight" />
          {venta.pagos.efectivo > 0 && <Fila a="Efectivo" b={pesos(venta.pagos.efectivo)} />}
          {venta.pagos.transferencia > 0 && <Fila a="Transferencia" b={pesos(venta.pagos.transferencia)} />}
        </div>
        <p className="border-t border-dashed border-neutral-400 pt-4 text-center text-sm font-semibold">Comprobante no válido como factura</p>
      </article>
      <div className="mt-5 flex items-center justify-between gap-4">
        {sePuedeAnular ? <button type="button" onClick={anular} className="min-h-11 text-[15px] font-semibold text-labial underline underline-offset-4">Anular venta</button> : <span />}
        <button type="button" className="boton px-10" onClick={alCerrar}>Listo</button>
      </div>
    </Modal>
  )
}
