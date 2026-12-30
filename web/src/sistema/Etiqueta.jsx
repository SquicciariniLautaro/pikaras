import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import QRCode from 'qrcode'
import { useBase } from '../estado/base.js'
import { PROVINCIAS } from '../datos/envios.js'
import { ubicacion } from '../datos/locales.js'
import { NEGOCIO } from '../datos/negocio.js'
import { IconoImprimir } from '../componentes/Iconos.jsx'

// Rotulo de 10 x 15 cm para pegar en la bolsa. El QR lleva el numero de pedido:
// en el sistema real, al escanearlo desde la Casa Central se abre ese pedido.
export default function Etiqueta() {
  const { numero } = useParams()
  const { pedidos, envios } = useBase()
  const pedido = pedidos.find((p) => p.numero === numero)
  const [qr, setQr] = useState('')

  useEffect(() => {
    QRCode.toDataURL(numero, { margin: 0, width: 280, errorCorrectionLevel: 'M' }).then(setQr)
  }, [numero])

  if (!pedido) {
    return <p className="p-10 text-center">No existe el pedido {numero}. <Link to="/sistema/central/pedidos" className="underline">Volver a pedidos</Link></p>
  }

  const envio = envios.find((e) => e.id === pedido.entrega.envioId)
  const provincia = PROVINCIAS.find((p) => p.id === pedido.entrega.provincia)?.nombre
  const prendas = pedido.items.reduce((s, i) => s + i.cantidad, 0)
  const pagado = pedido.estado !== 'pendiente'

  return (
    <div className="min-h-screen bg-neutral-200 py-8 print:bg-white print:py-0">
      <div className="no-imprimir mx-auto mb-5 flex w-[100mm] items-center justify-between">
        <Link to="/sistema/central/pedidos" className="text-sm underline underline-offset-4">Volver a pedidos</Link>
        <button type="button" className="boton px-4 py-2.5" onClick={() => window.print()}>
          <IconoImprimir className="size-[18px]" /> Imprimir
        </button>
      </div>

      <article className="mx-auto flex h-[150mm] w-[100mm] flex-col bg-white p-[6mm] text-[11px] leading-snug text-black shadow-lg print:shadow-none">
        <header className="flex items-start justify-between gap-3 border-b-2 border-black pb-[3mm]">
          <div>
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Pikaras" className="h-[11mm] w-auto" />
            <p className="mt-[2mm] text-[22px] leading-none font-extrabold tracking-tight">{pedido.numero}</p>
            <p className="mt-1">{new Date(pedido.fecha).toLocaleDateString('es-AR')}, {prendas} {prendas === 1 ? 'prenda' : 'prendas'}</p>
          </div>
          {qr && <img src={qr} alt={`Código QR del pedido ${pedido.numero}`} className="size-[26mm]" />}
        </header>

        <section className="border-b border-black py-[3mm]">
          <p className="font-semibold">Para</p>
          <p className="text-[17px] leading-tight font-extrabold">{pedido.cliente.nombre}</p>
          {envio.pideDireccion ? (
            <p className="mt-1 text-[12px]">
              {pedido.entrega.direccion && <>{pedido.entrega.direccion}<br /></>}
              {pedido.entrega.localidad}, {provincia}{pedido.entrega.codigoPostal && ` (CP ${pedido.entrega.codigoPostal})`}
            </p>
          ) : (
            <p className="mt-1 text-[12px]">Retira en {ubicacion(pedido.entrega.localRetiro)?.nombre ?? 'el local'}</p>
          )}
          {pedido.entrega.notas && <p className="mt-0.5">{pedido.entrega.notas}</p>}
          <p className="mt-1">Tel. {pedido.cliente.telefono}{pedido.cliente.dni && `, DNI ${pedido.cliente.dni}`}</p>
        </section>

        <section className="flex items-center justify-between gap-3 border-b border-black py-[3mm]">
          <div>
            <p className="font-semibold">Envío</p>
            <p className="text-[13px] font-semibold">{envio.nombre}</p>
            {pedido.seguimiento && <p>Seguimiento {pedido.seguimiento}</p>}
          </div>
          <p className={`rounded px-2 py-1 text-[12px] font-extrabold ${pagado ? 'border-2 border-black' : 'bg-black text-white'}`}>
            {pagado ? 'PAGADO' : 'FALTA PAGO'}
          </p>
        </section>

        <section className="flex-1 py-[3mm]">
          <p className="font-semibold">Contenido</p>
          <ul className="mt-1 space-y-0.5">
            {pedido.items.map((i) => (
              <li key={i.prendaId + i.talle} className="flex justify-between gap-2">
                <span>{i.cantidad} x {i.nombre} ({i.color})</span>
                <span className="font-semibold">Talle {i.talle}</span>
              </li>
            ))}
          </ul>
        </section>

        <footer className="border-t border-black pt-[2mm] text-[10px]">
          Remite: Pikaras, {NEGOCIO.direccion}. WhatsApp 388 15 437 8953
        </footer>
      </article>
    </div>
  )
}
