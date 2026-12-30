import { Link } from 'react-router'
import { LOCALES } from '../../datos/locales.js'
import { ESTADOS } from '../../datos/pedidos.js'
import { cuando } from '../../servicios/fechas.js'
import { inicioDelDia, porDia, resumen } from '../../servicios/finanzas.js'
import { pesos } from '../../servicios/precios.js'
import { buscarPrenda, cajaAbierta } from '../../servicios/reglas.js'
import { pendientesDeLaCentral, pendientesDelLocal } from '../pendientes.js'
import { useSistema } from '../sesion.jsx'
import { Caja, Lugar, Titulo } from '../ui.jsx'
import GraficoVentas from './GraficoVentas.jsx'

export default function Resumen() {
  const { base } = useSistema()
  const hoy = resumen(base, inicioDelDia())
  const pendientes = pendientesDeLaCentral(base)
  const demorados = base.pedidosLocales.filter((p) => ['pedido', 'en-camino'].includes(p.estado))
  const enCamino = base.traslados.filter((t) => t.estado === 'en-camino')
  const online = hoy.porCanal.find((c) => c.id === 'online')

  return (
    <>
      <Titulo detalle="Cómo viene el día en los tres locales y en la tienda online.">Hoy se vendieron {pesos(hoy.total.vendido)}</Titulo>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {LOCALES.map((l) => {
          const n = hoy.porCanal.find((c) => c.id === l.id)
          const caja = cajaAbierta(base, l.id)
          const avisos = pendientesDelLocal(base, l.id).total
          return (
            <li key={l.id} className="rounded-2xl p-5 text-white" style={{ background: l.fondo }}>
              <p className="text-sm font-medium">{l.corto}</p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight">{pesos(n.vendido)}</p>
              <p className="mt-1 text-[13px] text-white/85">{n.ventas} {n.ventas === 1 ? 'venta' : 'ventas'}, {n.unidades} prendas</p>
              <p className="mt-3 text-[13px] text-white/85">Caja {caja ? `abierta por ${caja.abrio}` : 'cerrada'}{avisos ? `. ${avisos} sin resolver` : ''}</p>
            </li>
          )
        })}
        <li className="rounded-2xl bg-[#0a6b60] p-5 text-white">
          <p className="text-sm font-medium">Tienda online</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight">{pesos(online.vendido)}</p>
          <p className="mt-1 text-[13px] text-white/85">{online.ventas} {online.ventas === 1 ? 'pedido pago' : 'pedidos pagos'}</p>
          <Link to="/sistema/central/pedidos" className="mt-3 inline-block text-[13px] font-medium underline underline-offset-4">{pendientes.online} para atender</Link>
        </li>
      </ul>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Caja titulo="Ventas de los últimos 14 días"><GraficoVentas dias={porDia(base, 14)} /></Caja>
        <div className="space-y-4">
          <Caja titulo="Últimos pedidos online" derecha={<Link to="/sistema/central/pedidos" className="text-[13px] underline underline-offset-4">Ver todos</Link>}>
            <ul className="divide-y divide-linea">
              {base.pedidos.slice(0, 4).map((p) => (
                <li key={p.numero} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0"><span className="font-semibold">{p.numero}</span>{!p.visto && <span className="ml-2 rounded-full bg-labial px-2 py-0.5 text-[11px] font-semibold text-white">Nuevo</span>}<span className="block truncate text-[13px] text-humo">{p.cliente.nombre}, {cuando(p.fecha)}</span></span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium ${ESTADOS[p.estado].color}`}>{ESTADOS[p.estado].nombre}</span>
                </li>
              ))}
            </ul>
          </Caja>
          <Caja titulo="Entre locales" detalle="Prendas y mercadería que se están moviendo.">
            {base.alertas.map((a) => (
              <p key={a.id} className="mb-3 rounded-xl bg-rose-100 px-3 py-2.5 text-sm text-vino">
                En <strong>{LOCALES.find((l) => l.id === a.ubicacionId)?.corto ?? 'Depósito'}</strong> no encontraron {buscarPrenda(base, a.prendaId).nombre} talle {a.talle}. <Link to="/sistema/central/stock" className="font-medium underline underline-offset-4">Corregir el stock</Link>
              </p>
            ))}
            {demorados.length + enCamino.length === 0 && <p className="text-sm text-humo">Nada en movimiento.</p>}
            <ul className="space-y-3 text-sm">
              {demorados.map((p) => (
                <li key={p.numero}>
                  <p className="font-medium">{buscarPrenda(base, p.prendaId).nombre}, talle {p.talle}</p>
                  <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-humo"><Lugar id={p.origen} /> a <Lugar id={p.local} />, {p.estado === 'pedido' ? 'sin mandar' : 'en camino'} {cuando(p.historial.at(-1).fecha)}</p>
                </li>
              ))}
              {enCamino.map((t) => (
                <li key={t.numero}>
                  <p className="font-medium">{t.items.reduce((s, i) => s + i.cantidad, 0)} prendas ({t.numero})</p>
                  <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-humo"><Lugar id={t.desde} /> a <Lugar id={t.hasta} />, en camino {cuando(t.historial.at(-1).fecha)}</p>
                </li>
              ))}
            </ul>
          </Caja>
        </div>
      </div>
    </>
  )
}
