// Configuracion del e-commerce: links de los catalogos, envios y ajustes.
import { useState } from 'react'
import { Link } from 'react-router'
import { PROVINCIAS } from '../../datos/envios.js'
import { LOCALES } from '../../datos/locales.js'
import { guardarAjustes, guardarEnvio } from '../../servicios/reglas.js'
import { useSistema } from '../sesion.jsx'
import { avisar } from '../avisos.js'
import { Caja, Campo, Lugar, Monto, Titulo } from '../ui.jsx'

const sitio = () => window.location.origin + import.meta.env.BASE_URL.replace(/\/$/, '')

export default function TiendaOnline() {
  const { base, ejecutar } = useSistema()
  const [d, setD] = useState({ aviso: base.ajustes.aviso, descuento: base.ajustes.descuentoTransferencia * 100, minimo: base.ajustes.minimoMayorista })
  const links = [{ id: 'online', nombre: 'Tienda general', ruta: '/', detalle: 'Vende lo que hay en el depósito.' },
    ...LOCALES.map((l) => ({ id: l.id, nombre: l.nombre, ruta: `/catalogo/${l.id}`, detalle: `Depósito y stock de ${l.corto}${l.id === 'mayorista' ? ', a precio mayorista' : ''}.` }))]

  function copiar(ruta) {
    navigator.clipboard?.writeText(sitio() + ruta).then(() => avisar('Link copiado.'), () => avisar('No se pudo copiar.', 'error'))
  }
  function guardar(e) {
    e.preventDefault()
    ejecutar(guardarAjustes, { cambios: { aviso: d.aviso.trim(), descuentoTransferencia: Math.min(50, Math.max(0, Number(d.descuento) || 0)) / 100, minimoMayorista: Math.max(1, Number(d.minimo) || 1) } }, 'Guardado. Ya se ve en la tienda.')
  }

  return (
    <>
      <Titulo detalle="Todo lo que compran por acá llega a “Pedidos online”.">Tienda online</Titulo>
      <div className="grid gap-4 lg:grid-cols-2">
        <Caja titulo="Un catálogo para cada local" detalle="Cada link se puede poner en el Instagram de ese local.">
          <ul className="divide-y divide-linea">
            {links.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm first:pt-0">
                <span className="min-w-0"><Link to={l.ruta} className="font-semibold underline underline-offset-4"><Lugar id={l.id} /></Link><span className="block text-[13px] text-humo">{l.detalle}</span></span>
                <button type="button" className="boton-borde px-4 py-2" onClick={() => copiar(l.ruta)}>Copiar link</button>
              </li>
            ))}
          </ul>
        </Caja>
        <Caja titulo="Ajustes">
          <form onSubmit={guardar} className="space-y-4">
            <Campo etiqueta="Cartel de arriba"><input className="campo" value={d.aviso} onChange={(e) => setD({ ...d, aviso: e.target.value })} /></Campo>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo etiqueta="Descuento por transferencia (%)"><input className="campo" type="number" min="0" max="50" value={d.descuento} onChange={(e) => setD({ ...d, descuento: e.target.value })} /></Campo>
              <Campo etiqueta="Compra mínima mayorista (prendas)"><input className="campo" type="number" min="1" value={d.minimo} onChange={(e) => setD({ ...d, minimo: e.target.value })} /></Campo>
            </div>
            <button type="submit" className="boton w-full">Guardar</button>
          </form>
        </Caja>
      </div>

      <Caja titulo="Formas de envío" detalle="Por ahora las tarifas y el seguimiento se cargan a mano. Cuando estén las cuentas con los correos se conectan de a una." className="mt-4">
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{base.envios.map((e) => <Envio key={e.id} envio={e} />)}</ul>
      </Caja>
    </>
  )
}

function Envio({ envio }) {
  const { ejecutar } = useSistema()
  const [precios, setPrecios] = useState(envio.precios)
  const conTarifa = envio.pideDireccion && !envio.pagaAlRetirar
  const cambio = conTarifa && PROVINCIAS.some((p) => precios[p.id] !== envio.precios[p.id])
  return (
    <li className={`rounded-2xl border border-linea p-4 ${envio.activo ? '' : 'bg-neutral-50'}`}>
      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className="font-semibold">{envio.nombre}</span>
        <span className="flex items-center gap-2 text-[13px] text-humo">{envio.activo ? 'Se ofrece' : 'Apagado'}
          <input type="checkbox" role="switch" checked={envio.activo} onChange={(e) => ejecutar(guardarEnvio, { id: envio.id, cambios: { activo: e.target.checked } }, e.target.checked ? 'Ya se ofrece en la tienda.' : 'Ya no se ofrece.')} className="size-5 accent-black" />
        </span>
      </label>
      {conTarifa ? (
        <div className="mt-3 space-y-2">
          {PROVINCIAS.map((p) => <label key={p.id} className="flex items-center justify-between gap-3 text-sm"><span className="text-humo">{p.nombre}</span><span className="w-36"><Monto valor={precios[p.id]} alCambiar={(n) => setPrecios({ ...precios, [p.id]: Number(n) })} className="py-2" /></span></label>)}
          {cambio && <button type="button" className="boton w-full py-2.5" onClick={() => ejecutar(guardarEnvio, { id: envio.id, cambios: { precios } }, 'Tarifas guardadas.')}>Guardar tarifas</button>}
        </div>
      ) : <p className="mt-2 text-sm text-humo">{envio.pagaAlRetirar ? 'La clienta paga el envío al retirar.' : 'Sin cargo.'}</p>}
    </li>
  )
}
