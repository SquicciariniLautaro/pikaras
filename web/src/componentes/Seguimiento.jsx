// En que paso esta un pedido, contado para la clienta.
import { ubicacion } from '../datos/locales.js'
import { diaYHora } from '../servicios/fechas.js'
import { IconoCheck } from './Iconos.jsx'

export default function Seguimiento({ pedido, envio }) {
  const retiro = pedido.entrega.envioId === 'retiro'
  if (pedido.estado === 'cancelado') return <p className="rounded-xl bg-neutral-200 px-4 py-3 text-sm">Este pedido se canceló.</p>
  const pasos = [
    ['pagado', 'Pago recibido'],
    ['preparado', retiro ? `Listo para retirar en ${ubicacion(pedido.entrega.localRetiro)?.nombre ?? 'el local'}` : 'Preparado'],
    ...(retiro ? [] : [['despachado', `En viaje por ${envio?.nombre ?? 'correo'}`]]),
    ['entregado', retiro ? 'Retirado' : 'Entregado'],
  ]
  const cuando = Object.fromEntries(pedido.historial.map((h) => [h.estado, h.fecha]))
  return (
    <div>
      <ol className="space-y-4">
        {[['pendiente', 'Pedido recibido', pedido.fecha], ...pasos.map(([id, texto]) => [id, texto, cuando[id]])].map(([id, texto, fecha]) => (
          <li key={id} className={`flex items-start gap-3 text-sm ${fecha ? '' : 'text-humo'}`}>
            <span className={`grid size-6 shrink-0 place-items-center rounded-full ${fecha ? 'bg-tinta text-white' : 'border border-neutral-400'}`}>{fecha && <IconoCheck className="size-4" />}</span>
            <span className="pt-0.5"><span className={fecha ? 'font-semibold' : ''}>{texto}</span>{fecha && <span className="block text-[13px] text-humo">{diaYHora(fecha)}</span>}</span>
          </li>
        ))}
      </ol>
      {pedido.seguimiento && (
        <p className="mt-5 text-sm">Número de seguimiento <strong className="font-semibold">{pedido.seguimiento}</strong>
          {envio?.seguimiento && <>. <a href={envio.seguimiento} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">Seguirlo en la página del correo</a></>}
        </p>
      )}
    </div>
  )
}
