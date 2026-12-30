// Ticket de 80 mm para la clienta: una venta (V-...) o un pedido a otro local (PL-...).
import { useNavigate, useParams } from 'react-router'
import { nombreMedio, ubicacion } from '../datos/locales.js'
import { NEGOCIO } from '../datos/negocio.js'
import { useBase } from '../estado/base.js'
import { diaYHora } from '../servicios/fechas.js'
import { pesos } from '../servicios/precios.js'
import { buscarPrenda } from '../servicios/reglas.js'
import { IconoImprimir } from '../componentes/Iconos.jsx'

function Fila({ a, b, fuerte }) {
  return <div className={`flex justify-between gap-3 ${fuerte ? 'text-[15px] font-extrabold' : ''}`}><span>{a}</span><span className="shrink-0">{b}</span></div>
}

export default function Ticket() {
  const { numero } = useParams()
  const base = useBase()
  const navegar = useNavigate()
  const pedido = base.pedidosLocales.find((p) => p.numero === numero)
  const venta = base.ventas.find((v) => v.numero === numero)
  if (!pedido && !venta) return <p className="p-10 text-center">No existe el ticket {numero}.</p>
  const local = ubicacion(pedido?.local ?? venta.canal)
  const items = pedido ? [{ prendaId: pedido.prendaId, talle: pedido.talle, cantidad: 1, precio: pedido.precio }] : venta.items
  const datos = pedido ?? venta

  return (
    <div className="min-h-screen bg-neutral-200 py-8 print:bg-white print:py-0">
      <style>{'@media print { @page { size: 80mm 200mm; margin: 0 } }'}</style>
      <div className="no-imprimir mx-auto mb-5 flex w-[80mm] items-center justify-between">
        <button type="button" onClick={() => navegar(-1)} className="text-sm underline underline-offset-4">Volver</button>
        <button type="button" className="boton px-4 py-2.5" onClick={() => window.print()}><IconoImprimir className="size-[18px]" /> Imprimir</button>
      </div>
      <article className="mx-auto w-[80mm] bg-white p-[5mm] text-[12px] leading-snug text-black shadow-lg print:shadow-none">
        <header className="border-b border-dashed border-black pb-3 text-center">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Pikaras" className="mx-auto h-10 w-auto" />
          <p className="mt-2 font-semibold">{local.nombre}</p>
          <p>{local.lugar}</p>
        </header>
        <div className="space-y-0.5 border-b border-dashed border-black py-3">
          <Fila a={pedido ? 'Pedido' : 'Ticket'} b={numero} />
          <Fila a="Fecha" b={diaYHora(datos.fecha)} />
          <Fila a="Atendió" b={pedido ? pedido.historial[0].quien : venta.vendio} />
          {(pedido?.clienta.nombre ?? venta?.clienta) && <Fila a="Clienta" b={pedido?.clienta.nombre ?? venta.clienta} />}
        </div>
        <div className="space-y-1.5 border-b border-dashed border-black py-3">
          {items.map((i, n) => (
            <Fila key={n} a={`${i.cantidad} x ${buscarPrenda(base, i.prendaId).nombre}, talle ${i.talle}`} b={pesos(i.precio * i.cantidad)} />
          ))}
          {datos.promo && <Fila a={datos.promo} b={`−${pesos(datos.descuento ?? datos.precio - datos.total)}`} />}
        </div>
        <div className="space-y-0.5 py-3">
          <Fila fuerte a="Total" b={pesos(datos.total)} />
          {Object.entries(datos.pagos).filter(([, n]) => n).map(([m, n]) => <Fila key={m} a={nombreMedio(m)} b={pesos(n)} />)}
          {pedido && pedido.total > pedido.pagado && <Fila a="Falta pagar" b={pesos(pedido.total - pedido.pagado)} />}
        </div>
        {pedido?.entrega === 'retira' && (
          <div className="mb-3 border-2 border-black p-2 text-center">
            <p>Retirala en {ubicacion(pedido.origen).nombre} con este código</p>
            <p className="text-2xl font-extrabold tracking-widest">{pedido.codigo}</p>
          </div>
        )}
        <footer className="border-t border-dashed border-black pt-3 text-center text-[11px]">
          <p>Cambios con este ticket en cualquiera de los tres locales.</p>
          <p className="mt-1">@{NEGOCIO.instagram}</p>
          <p className="mt-2 font-semibold">Comprobante no válido como factura</p>
        </footer>
      </article>
    </div>
  )
}
