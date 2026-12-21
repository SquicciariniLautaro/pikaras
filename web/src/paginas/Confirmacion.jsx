import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTienda } from '../estado/tienda.jsx'
import { ENVIOS } from '../datos/envios.js'
import { NEGOCIO } from '../datos/negocio.js'
import { pesos } from '../servicios/precios.js'
import { IconoCheck, IconoWhatsApp } from '../componentes/Iconos.jsx'

export default function Confirmacion() {
  const { numero } = useParams()
  const { pedidos, actualizarPedido } = useTienda()
  const pedido = pedidos.find((p) => p.numero === numero)
  const [copiado, setCopiado] = useState(false)

  if (!pedido) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <p className="text-2xl font-extrabold">No encontramos ese pedido</p>
        <Link to="/" className="boton mt-6">Volver a la tienda</Link>
      </div>
    )
  }

  const envio = ENVIOS.find((e) => e.id === pedido.entrega.envioId)
  const { partes } = pedido.cuentas
  const nombre = pedido.cliente.nombre.split(' ')[0]
  const debeTransferir = partes.transferencia > 0 && pedido.estado === 'pendiente'
  const debeMercadoPago = partes.mercadoPago > 0 && pedido.estado === 'pendiente' && pedido.pago.forma === 'combinado' && !pedido.pago.mercadoPagoAcreditado
  const textoComprobante = encodeURIComponent(
    `Hola Pikaras! Te paso el comprobante de mi pedido ${pedido.numero} por ${pesos(partes.transferencia)}.`)

  function copiarAlias() {
    navigator.clipboard?.writeText(NEGOCIO.transferencia.alias)
    setCopiado(true)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pt-10 sm:px-6 md:pt-16">
      <span className="grid size-14 place-items-center rounded-full bg-vino text-white"><IconoCheck className="size-7" /></span>
      <h1 className="mt-6 text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">
        {pedido.estado === 'pendiente' ? `¡Listo, ${nombre}! Tus prendas están reservadas.` : `¡Gracias, ${nombre}! Tu pedido está pago.`}
      </h1>
      <p className="mt-3 text-humo">
        Pedido <strong className="font-semibold text-tinta">{pedido.numero}</strong>. Te escribimos al {pedido.cliente.telefono} para contarte cómo va.
      </p>

      {debeTransferir && (
        <section className="mt-8 rounded-3xl bg-polvo p-6">
          <h2 className="font-semibold">Transferí {pesos(partes.transferencia)}</h2>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-humo">Alias</dt>
            <dd className="flex items-center gap-3 font-semibold">
              {NEGOCIO.transferencia.alias}
              <button type="button" onClick={copiarAlias} className="text-[13px] font-medium text-vino underline underline-offset-4">
                {copiado ? 'Copiado' : 'Copiar'}
              </button>
            </dd>
            <dt className="text-humo">Titular</dt><dd>{NEGOCIO.transferencia.titular}</dd>
            <dt className="text-humo">Banco</dt><dd>{NEGOCIO.transferencia.banco}</dd>
          </dl>
          <a href={`https://wa.me/${NEGOCIO.whatsapp}?text=${textoComprobante}`} target="_blank" rel="noreferrer" className="boton mt-5 w-full sm:w-auto">
            <IconoWhatsApp className="size-[18px]" /> Mandar el comprobante
          </a>
          <p className="mt-3 text-[13px] text-humo">Reservamos las prendas por 24 horas mientras esperamos la transferencia.</p>
        </section>
      )}

      {debeMercadoPago && (
        <section className="mt-4 rounded-3xl border border-linea p-6">
          <h2 className="font-semibold">Pagá {pesos(partes.mercadoPago)} con Mercado Pago</h2>
          <p className="mt-1 text-sm text-humo">En la tienda real este botón abre Mercado Pago. En la demo lo marca como acreditado.</p>
          <button type="button" className="boton-borde mt-4" onClick={() => actualizarPedido(pedido.numero, { pago: { ...pedido.pago, mercadoPagoAcreditado: true } })}>
            Pagar con Mercado Pago
          </button>
        </section>
      )}

      <section className="mt-8 border-t border-linea pt-6">
        <h2 className="font-semibold">Resumen</h2>
        <ul className="mt-4 space-y-3">
          {pedido.items.map((i) => (
            <li key={i.prendaId + i.talle} className="flex items-center gap-3 text-sm">
              <img src={i.foto} alt="" className="h-16 w-12 rounded-md object-cover object-[50%_35%]" />
              <span className="flex-1">{i.nombre}, talle {i.talle}{i.cantidad > 1 ? ` (x${i.cantidad})` : ''}</span>
              <span className="font-medium">{pesos(i.precio * i.cantidad)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-humo">Entrega</dt><dd>{envio?.nombre}</dd></div>
          {pedido.entrega.localidad && (
            <div className="flex justify-between"><dt className="text-humo">Destino</dt><dd className="text-right">{[pedido.entrega.direccion, pedido.entrega.localidad].filter(Boolean).join(', ')}</dd></div>
          )}
          <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{pesos(pedido.cuentas.total)}</dd></div>
        </dl>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link to="/" className="boton-borde">Seguir mirando</Link>
        <Link to="/panel" className="px-2 py-3 text-sm text-humo underline underline-offset-4 hover:text-tinta">Ver cómo le llega al local</Link>
      </div>
    </div>
  )
}
