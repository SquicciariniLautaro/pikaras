// Los pedidos de la tienda online llegan aca, vengan del catalogo que vengan.
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ubicacion } from '../../datos/locales.js'
import { ESTADOS, ORDEN_ESTADOS } from '../../datos/pedidos.js'
import { PROVINCIAS } from '../../datos/envios.js'
import { urlFoto } from '../../componentes/foto.js'
import { IconoImprimir, IconoWhatsApp } from '../../componentes/Iconos.jsx'
import { hacer } from '../../estado/base.js'
import { cuando } from '../../servicios/fechas.js'
import { pesos, telefonoWhatsApp } from '../../servicios/precios.js'
import { avanzarPedido, cancelarPedido, faltaSeparar, marcarVistos } from '../../servicios/reglas.js'
import Paginas, { usePaginas } from '../../componentes/Paginas.jsx'
import { useSistema } from '../sesion.jsx'
import { Lugar, Titulo } from '../ui.jsx'

const FORMA_PAGO = { mercadopago: 'Mercado Pago', transferencia: 'Transferencia', combinado: 'Transferencia + Mercado Pago' }

// Mensaje listo para mandarle a la clienta segun en que paso esta su pedido.
function mensajeClienta(pedido, envio) {
  const nombre = pedido.cliente.nombre.split(' ')[0]
  const textos = {
    pendiente: `Hola ${nombre}! Te escribimos de Pikaras por tu pedido ${pedido.numero}. Te recordamos que lo tenemos reservado esperando la transferencia.`,
    pagado: `Hola ${nombre}! Recibimos el pago de tu pedido ${pedido.numero}. Ya lo estamos preparando.`,
    preparado: envio.id === 'retiro'
      ? `Hola ${nombre}! Tu pedido ${pedido.numero} ya está listo para retirar en ${ubicacion(pedido.entrega.localRetiro)?.nombre ?? 'el local'}.`
      : `Hola ${nombre}! Tu pedido ${pedido.numero} ya está preparado y sale mañana por ${envio.nombre}.`,
    despachado: `Hola ${nombre}! Tu pedido ${pedido.numero} salió por ${envio.nombre}.${pedido.seguimiento ? ` Número de seguimiento: ${pedido.seguimiento}` : ''}`,
    entregado: `Hola ${nombre}! Gracias por comprar en Pikaras. Si nos etiquetás en Instagram con lo que compraste, te compartimos.`,
    cancelado: `Hola ${nombre}! Cancelamos tu pedido ${pedido.numero}. Cualquier duda escribinos.`,
  }
  return encodeURIComponent(textos[pedido.estado])
}

export default function Pedidos() {
  const { base, quien } = useSistema()
  const { pedidos } = base
  const [filtro, setFiltro] = useState('todos')
  const [abierto, setAbierto] = useState(pedidos[0]?.numero)
  // Lo que era nuevo al entrar se sigue marcando mientras se mira esta pantalla.
  const [nuevos] = useState(() => pedidos.filter((p) => !p.visto).map((p) => p.numero))
  const hayNuevos = pedidos.some((p) => !p.visto)
  useEffect(() => {
    if (hayNuevos) hacer(marcarVistos, { quien })
  }, [hayNuevos, quien])
  const lista = filtro === 'todos' ? pedidos : pedidos.filter((p) => p.estado === filtro)
  const paginas = usePaginas(lista, { clave: filtro })

  return (
    <>
      <Titulo detalle="Llegan solos cuando una clienta compra, desde la tienda general o desde el catálogo de un local.">Pedidos online</Titulo>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
        {['todos', ...ORDEN_ESTADOS, 'cancelado'].map((e) => {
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
      ) : (<>
        <ul className="mt-5 space-y-3">
          {paginas.visibles.map((p) => (
            <Pedido key={p.numero} pedido={p} nuevo={nuevos.includes(p.numero) || !p.visto} abierto={abierto === p.numero} alTocar={() => setAbierto(abierto === p.numero ? null : p.numero)} />
          ))}
        </ul>
        <Paginas {...paginas} de="pedidos" />
      </>)}
    </>
  )
}

function Pedido({ pedido, nuevo, abierto, alTocar }) {
  const { base, ejecutar } = useSistema()
  const [seguimiento, setSeguimiento] = useState(pedido.seguimiento)
  const envio = base.envios.find((e) => e.id === pedido.entrega.envioId)
  const estado = ESTADOS[pedido.estado]
  const prendas = pedido.items.reduce((s, i) => s + i.cantidad, 0)
  const provincia = PROVINCIAS.find((p) => p.id === pedido.entrega.provincia)?.nombre
  const pasar = (hacia, extra = {}) => ejecutar(avanzarPedido, { numero: pedido.numero, estado: hacia, ...extra }, `${pedido.numero}: ${ESTADOS[hacia].nombre.toLowerCase()}.`)
  const faltan = faltaSeparar(pedido)
  const vencida = pedido.estado === 'pendiente' && Date.now() - new Date(pedido.fecha) > 24 * 3600 * 1000

  function cancelar() {
    if (confirm(`¿Cancelar ${pedido.numero}? Las prendas vuelven al stock.${pedido.estado === 'pendiente' ? '' : ' Acordate de devolverle la plata.'}`)) ejecutar(cancelarPedido, { numero: pedido.numero }, 'Cancelado. Las prendas volvieron al stock.')
  }

  return (
    <li className="overflow-hidden rounded-2xl border border-linea bg-white">
      <button type="button" onClick={alTocar} aria-expanded={abierto} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5 text-left sm:flex-nowrap">
        <span className="font-semibold">{pedido.numero}{nuevo && <span className="ml-2 rounded-full bg-labial px-2 py-0.5 text-[11px] text-white">Nuevo</span>}</span>
        <span className="order-1 w-full min-w-0 truncate text-sm sm:order-none sm:w-auto sm:flex-1">
          {pedido.cliente.nombre} <span className="text-humo">en {pedido.entrega.localidad}</span>
        </span>
        {pedido.arrepentimiento && pedido.estado !== 'cancelado' && <span className="rounded-full bg-labial px-2.5 py-1 text-[12px] font-medium text-white">Quiere devolverlo</span>}
        <span className={`ml-auto rounded-full px-2.5 py-1 text-[12px] font-medium ${estado.color}`}>{estado.nombre}</span>
        <span className="order-1 flex-1 text-[13px] text-humo sm:order-none sm:flex-none">{prendas} {prendas === 1 ? 'prenda' : 'prendas'}, {cuando(pedido.fecha)}</span>
        <span className="order-1 font-semibold sm:order-none sm:w-28 sm:text-right">{pesos(pedido.cuentas.total)}</span>
      </button>

      {abierto && (
        <div className="grid animate-entrar gap-6 border-t border-linea px-4 py-5 md:grid-cols-[1.2fr_1fr]">
          <div>
            <ul className="space-y-2.5">
              {pedido.items.map((i) => (
                <li key={i.prendaId + i.talle} className="flex items-center gap-3 text-sm">
                  <img src={urlFoto(i.foto)} alt="" className="h-14 w-11 rounded-md object-cover object-[50%_35%]" />
                  <span className="flex-1">{i.nombre}<br /><span className="text-humo">Talle {i.talle}, {i.color}{i.cantidad > 1 ? `, x${i.cantidad}` : ''}</span><br />
                    <span className="text-[13px] text-humo">Sale de {i.origenes.map((o) => <Lugar key={o.ubicacionId} id={o.ubicacionId} className="mr-2" />)}</span></span>
                  <span>{pesos(i.precio * i.cantidad)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-sm">
              <dt className="text-humo">Clienta</dt><dd>{pedido.cliente.nombre}{pedido.cliente.dni ? `, DNI ${pedido.cliente.dni}` : ''}</dd>
              <dt className="text-humo">WhatsApp</dt><dd>{pedido.cliente.telefono}</dd>
              {pedido.canal !== 'online' && (<><dt className="text-humo">Compró en</dt><dd>Catálogo de <Lugar id={pedido.canal} /></dd></>)}
              <dt className="text-humo">Entrega</dt><dd>{envio.nombre}{pedido.entrega.localRetiro && envio.id === 'retiro' && <> (<Lugar id={pedido.entrega.localRetiro} />)</>}</dd>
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
              {pedido.cuentas.descuento > 0 && (<><dt className="text-humo">Descuento</dt><dd>{pesos(pedido.cuentas.descuento)} ({pedido.cuentas.promo ?? 'transferencia'})</dd></>)}
              <dt className="text-humo">Envío</dt><dd>{envio.pagaAlRetirar ? 'Lo paga al retirar' : pesos(pedido.cuentas.envio)}</dd>
            </dl>
          </div>

          <div className="space-y-3 md:border-l md:border-linea md:pl-6">
            {pedido.arrepentimiento && pedido.estado !== 'cancelado' && (
              <div className="rounded-xl bg-rose-100 p-3.5 text-sm text-vino">
                <p className="font-semibold">Pidió devolver la compra ({pedido.arrepentimiento.codigo}), {cuando(pedido.arrepentimiento.fecha)}</p>
                {pedido.arrepentimiento.motivo && <p className="mt-1">"{pedido.arrepentimiento.motivo}"</p>}
                <button type="button" className="mt-2 font-semibold underline underline-offset-4" onClick={cancelar}>Aceptar y devolver al stock</button>
              </div>
            )}
            <p className="text-sm font-semibold">Siguiente paso</p>
            {vencida && <p className="text-sm text-labial">Pasaron más de 24 horas sin pago. Si no va a pagar, cancelalo para liberar las prendas.</p>}
            {pedido.estado === 'pendiente' && (
              <button type="button" className="boton w-full" onClick={() => pasar('pagado')}>Ya pagó: marcar como pagado</button>
            )}
            {pedido.estado === 'pagado' && faltan.length > 0 && (
              <p className="rounded-xl bg-amber-100 px-3.5 py-3 text-sm text-amber-900">Falta que {faltan.map((l) => ubicacion(l).corto).join(' y ')} separe su prenda. Ya le llegó el aviso.</p>
            )}
            {pedido.estado === 'pagado' && (
              <button type="button" className="boton w-full" disabled={faltan.length > 0} onClick={() => pasar('preparado')}>Marcar como preparado</button>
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
            {pedido.estado === 'cancelado' && <p className="text-sm text-humo">Cancelado. Las prendas volvieron al stock.</p>}

            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link to={`/sistema/etiqueta/${pedido.numero}`} target="_blank" className="boton-borde px-3">
                <IconoImprimir className="size-[18px]" /> Etiqueta
              </Link>
              <a href={`https://wa.me/${telefonoWhatsApp(pedido.cliente.telefono)}?text=${mensajeClienta(pedido, envio)}`} target="_blank" rel="noreferrer" className="boton-borde px-3">
                <IconoWhatsApp className="size-[18px]" /> Avisarle
              </a>
            </div>
            {['pendiente', 'pagado', 'preparado'].includes(pedido.estado) && <button type="button" onClick={cancelar} className="text-[13px] text-humo underline underline-offset-4 hover:text-labial">Cancelar pedido</button>}
          </div>
        </div>
      )}
    </li>
  )
}
