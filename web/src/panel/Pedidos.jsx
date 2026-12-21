import { useState } from 'react'
import { Link } from 'react-router'
import { useTienda } from '../estado/tienda.jsx'
import { ESTADOS, ORDEN_ESTADOS } from '../datos/pedidos.js'
import { ENVIOS, PROVINCIAS } from '../datos/envios.js'
import { pesos, telefonoWhatsApp } from '../servicios/precios.js'
import { IconoImprimir, IconoWhatsApp } from '../componentes/Iconos.jsx'

const FORMA_PAGO = { mercadopago: 'Mercado Pago', transferencia: 'Transferencia', combinado: 'Transferencia + Mercado Pago' }

function cuando(fecha) {
  const minutos = Math.round((Date.now() - new Date(fecha)) / 60000)
  if (minutos < 1) return 'recién'
  if (minutos < 60) return `hace ${minutos} min`
  const horas = Math.round(minutos / 60)
  if (horas < 24) return `hace ${horas} h`
  return new Date(fecha).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

// Mensaje listo para mandarle a la clienta segun en que paso esta su pedido.
function mensajeClienta(pedido, envio) {
  const nombre = pedido.cliente.nombre.split(' ')[0]
  const textos = {
    pendiente: `Hola ${nombre}! Te escribimos de Pikaras por tu pedido ${pedido.numero}. Te recordamos que lo tenemos reservado esperando la transferencia.`,
    pagado: `Hola ${nombre}! Recibimos el pago de tu pedido ${pedido.numero}. Ya lo estamos preparando.`,
    preparado: envio.id === 'retiro'
      ? `Hola ${nombre}! Tu pedido ${pedido.numero} ya está listo para retirar en el local de Perico.`
      : `Hola ${nombre}! Tu pedido ${pedido.numero} ya está preparado y sale mañana por ${envio.nombre}.`,
    despachado: `Hola ${nombre}! Tu pedido ${pedido.numero} salió por ${envio.nombre}.${pedido.seguimiento ? ` Número de seguimiento: ${pedido.seguimiento}` : ''}`,
    entregado: `Hola ${nombre}! Gracias por comprar en Pikaras. Si nos etiquetás en Instagram con lo que compraste, te compartimos.`,
  }
  return encodeURIComponent(textos[pedido.estado])
}

export default function Pedidos() {
  const { pedidos } = useTienda()
  const [filtro, setFiltro] = useState('todos')
  const [abierto, setAbierto] = useState(pedidos[0]?.numero)
  const lista = filtro === 'todos' ? pedidos : pedidos.filter((p) => p.estado === filtro)

  return (
    <>
      <div className="tira -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label="Filtrar por estado">
        {['todos', ...ORDEN_ESTADOS].map((e) => {
          const cuantos = e === 'todos' ? pedidos.length : pedidos.filter((p) => p.estado === e).length
          return (
            <button key={e} type="button" onClick={() => setFiltro(e)} aria-pressed={filtro === e}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium ${filtro === e ? 'border-tinta bg-tinta text-white' : 'border-linea bg-white hover:border-tinta'}`}>
              {e === 'todos' ? 'Todos' : ESTADOS[e].nombre} <span className="opacity-60">{cuantos}</span>
            </button>
          )
        })}
      </div>

      {lista.length === 0 ? (
        <p className="py-16 text-center text-humo">No hay pedidos en este estado.</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {lista.map((p) => (
            <Pedido key={p.numero} pedido={p} abierto={abierto === p.numero} alTocar={() => setAbierto(abierto === p.numero ? null : p.numero)} />
          ))}
        </ul>
      )}
    </>
  )
}

function Pedido({ pedido, abierto, alTocar }) {
  const { actualizarPedido } = useTienda()
  const [seguimiento, setSeguimiento] = useState(pedido.seguimiento)
  const envio = ENVIOS.find((e) => e.id === pedido.entrega.envioId)
  const estado = ESTADOS[pedido.estado]
  const prendas = pedido.items.reduce((s, i) => s + i.cantidad, 0)
  const provincia = PROVINCIAS.find((p) => p.id === pedido.entrega.provincia)?.nombre
  const pasar = (nuevo, extra = {}) => actualizarPedido(pedido.numero, { estado: nuevo, ...extra })

  return (
    <li className="overflow-hidden rounded-2xl border border-linea bg-white">
      <button type="button" onClick={alTocar} aria-expanded={abierto} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5 text-left sm:flex-nowrap">
        <span className="font-semibold">{pedido.numero}</span>
        <span className="min-w-0 flex-1 truncate text-sm">
          {pedido.cliente.nombre} <span className="text-humo">en {pedido.entrega.localidad}</span>
        </span>
        <span className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${estado.color}`}>{estado.nombre}</span>
        <span className="w-full text-[13px] text-humo sm:w-auto">{prendas} {prendas === 1 ? 'prenda' : 'prendas'}, {cuando(pedido.fecha)}</span>
        <span className="font-semibold sm:w-28 sm:text-right">{pesos(pedido.cuentas.total)}</span>
      </button>

      {abierto && (
        <div className="grid animate-entrar gap-6 border-t border-linea px-4 py-5 md:grid-cols-[1.2fr_1fr]">
          <div>
            <ul className="space-y-2.5">
              {pedido.items.map((i) => (
                <li key={i.prendaId + i.talle} className="flex items-center gap-3 text-sm">
                  <img src={i.foto} alt="" className="h-14 w-11 rounded-md object-cover object-[50%_35%]" />
                  <span className="flex-1">{i.nombre}<br /><span className="text-humo">Talle {i.talle}, {i.color}{i.cantidad > 1 ? `, x${i.cantidad}` : ''}</span></span>
                  <span>{pesos(i.precio * i.cantidad)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-sm">
              <dt className="text-humo">Clienta</dt><dd>{pedido.cliente.nombre}{pedido.cliente.dni ? `, DNI ${pedido.cliente.dni}` : ''}</dd>
              <dt className="text-humo">WhatsApp</dt><dd>{pedido.cliente.telefono}</dd>
              <dt className="text-humo">Entrega</dt><dd>{envio.nombre}</dd>
              {envio.pideDireccion && (<>
                <dt className="text-humo">Destino</dt>
                <dd>{[pedido.entrega.direccion, pedido.entrega.localidad, provincia, pedido.entrega.codigoPostal && `CP ${pedido.entrega.codigoPostal}`].filter(Boolean).join(', ')}{pedido.entrega.notas ? ` (${pedido.entrega.notas})` : ''}</dd>
              </>)}
              <dt className="text-humo">Pago</dt>
              <dd>
                {FORMA_PAGO[pedido.pago.forma]}
                {pedido.pago.forma === 'combinado' && (
                  <span className="block text-humo">
                    {pesos(pedido.cuentas.partes.transferencia)} transferencia y {pesos(pedido.cuentas.partes.mercadoPago)} Mercado Pago
                    {pedido.pago.mercadoPagoAcreditado ? ' (MP acreditado)' : ''}
                  </span>
                )}
              </dd>
              {pedido.cuentas.descuento > 0 && (<><dt className="text-humo">Descuento</dt><dd>{pesos(pedido.cuentas.descuento)}</dd></>)}
              <dt className="text-humo">Envío</dt><dd>{envio.pagaAlRetirar ? 'Lo paga al retirar' : pesos(pedido.cuentas.envio)}</dd>
            </dl>
          </div>

          <div className="space-y-3 md:border-l md:border-linea md:pl-6">
            <p className="text-sm font-semibold">Siguiente paso</p>
            {pedido.estado === 'pendiente' && (
              <button type="button" className="boton w-full" onClick={() => pasar('pagado')}>Ya pagó: marcar como pagado</button>
            )}
            {pedido.estado === 'pagado' && (
              <button type="button" className="boton w-full" onClick={() => pasar('preparado')}>Marcar como preparado</button>
            )}
            {pedido.estado === 'preparado' && (envio.id === 'retiro' ? (
              <button type="button" className="boton w-full" onClick={() => pasar('entregado')}>Lo retiró: marcar entregado</button>
            ) : (
              <div className="space-y-2">
                <label htmlFor={`seg-${pedido.numero}`} className="etiqueta-campo">Número de seguimiento de {envio.nombre.split(' ')[0]}</label>
                <input id={`seg-${pedido.numero}`} className="campo" inputMode="numeric" value={seguimiento} onChange={(e) => setSeguimiento(e.target.value)} />
                <button type="button" className="boton w-full" onClick={() => pasar('despachado', { seguimiento })}>Marcar como enviado</button>
              </div>
            ))}
            {pedido.estado === 'despachado' && (
              <>
                {pedido.seguimiento && <p className="text-sm">Seguimiento: <strong>{pedido.seguimiento}</strong></p>}
                <button type="button" className="boton w-full" onClick={() => pasar('entregado')}>Marcar como entregado</button>
              </>
            )}
            {pedido.estado === 'entregado' && <p className="text-sm text-humo">Pedido terminado.</p>}

            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link to={`/panel/etiqueta/${pedido.numero}`} target="_blank" className="boton-borde px-3">
                <IconoImprimir className="size-[18px]" /> Etiqueta
              </Link>
              <a href={`https://wa.me/${telefonoWhatsApp(pedido.cliente.telefono)}?text=${mensajeClienta(pedido, envio)}`} target="_blank" rel="noreferrer" className="boton-borde px-3">
                <IconoWhatsApp className="size-[18px]" /> Avisarle
              </a>
            </div>
          </div>
        </div>
      )}
    </li>
  )
}
