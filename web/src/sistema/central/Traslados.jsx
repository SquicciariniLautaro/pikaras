// Repartir mercaderia entre el deposito y los locales, y despachar lo que los
// locales le piden al deposito.
import { useState } from 'react'
import { UBICACIONES, ubicacion } from '../../datos/locales.js'
import { cuando } from '../../servicios/fechas.js'
import { buscarPrenda, cancelarTraslado, crearTraslado, enviarTraslado, ESTADOS_PEDIDO_LOCAL, existencia, mandarPedidoLocal, noSeEncontro } from '../../servicios/reglas.js'
import { pendientesDeLaCentral } from '../pendientes.js'
import RecibirTraslado from '../RecibirTraslado.jsx'
import Paginas, { usePaginas } from '../../componentes/Paginas.jsx'
import { useSistema } from '../sesion.jsx'
import { Caja, Campo, Lugar, MiniPrenda, Modal, Titulo, Vacio } from '../ui.jsx'

const ESTADOS = { 'a-enviar': 'Sin salir', 'en-camino': 'En camino', recibido: 'Recibido', cancelado: 'Cancelado' }

export default function Traslados() {
  const { base, ejecutar } = useSistema()
  const [creando, setCreando] = useState(false)
  const { deposito, llegan } = pendientesDeLaCentral(base)
  const traslados = usePaginas(base.traslados)
  const pedidas = usePaginas(base.pedidosLocales)

  return (
    <>
      <Titulo detalle="Lo que sale de un lugar no aparece en el otro hasta que alguien confirma que llegó."
        derecha={<button type="button" className="boton" onClick={() => setCreando(true)}>Mandar mercadería</button>}>Traslados</Titulo>

      {(deposito.length > 0 || llegan.length > 0) && (
        <Caja titulo="Para resolver en el depósito" className="mb-4">
          <ul className="grid gap-4 md:grid-cols-2">
            {deposito.map((p) => (
              <li key={p.numero} className="space-y-3">
                <MiniPrenda prenda={buscarPrenda(base, p.prendaId)}>Talle {p.talle}, {p.numero}<br />La pide <Lugar id={p.local} /></MiniPrenda>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="boton px-4" onClick={() => ejecutar(mandarPedidoLocal, { numero: p.numero }, 'En camino.')}>Está, la mando</button>
                  <button type="button" className="boton-borde px-4" onClick={() => ejecutar(noSeEncontro, { numero: p.numero }, 'Avisamos al local.')}>No está</button>
                </div>
              </li>
            ))}
            {llegan.map((t) => <li key={t.numero}><RecibirTraslado traslado={t} /></li>)}
          </ul>
        </Caja>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Caja titulo="Mercadería repartida">
          {base.traslados.length === 0 ? <Vacio>Todavía no hay traslados.</Vacio> : (<>
            <ul className="divide-y divide-linea">
              {traslados.visibles.map((t) => (
                <li key={t.numero} className="py-3.5 text-sm first:pt-0">
                  <p className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex flex-wrap items-center gap-2 font-semibold">{t.numero} <span className="flex items-center gap-2 font-normal"><Lugar id={t.desde} /> a <Lugar id={t.hasta} /></span></span>
                    <span className="text-[13px] font-medium">{ESTADOS[t.estado]}, {cuando(t.historial.at(-1).fecha)}</span>
                  </p>
                  <p className="mt-1 text-[13px] text-humo">{t.items.map((i) => `${i.cantidad} ${buscarPrenda(base, i.prendaId).nombre} ${i.talle}`).join(', ')}</p>
                  {t.faltan > 0 && <p className="mt-1 text-[13px] font-medium text-labial">Faltó {t.faltan}: salieron {t.items.reduce((s, i) => s + i.cantidad, 0)} y llegaron {t.items.reduce((s, i) => s + i.recibidas, 0)}.</p>}
                  {t.estado === 'a-enviar' && (
                    <p className="mt-2 flex flex-wrap items-center gap-4">
                      {t.desde === 'deposito'
                        ? <button type="button" className="boton px-4 py-2" onClick={() => ejecutar(enviarTraslado, { numero: t.numero }, 'En camino.')}>Ya salió del depósito</button>
                        : <span className="text-[13px] text-humo">Falta que {ubicacion(t.desde).corto} lo mande.</span>}
                      <button type="button" className="text-[13px] text-humo underline underline-offset-4" onClick={() => ejecutar(cancelarTraslado, { numero: t.numero }, 'Cancelado. Volvió al stock.')}>Cancelar</button>
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <Paginas {...traslados} de="traslados" />
          </>)}
        </Caja>

        <Caja titulo="Prendas pedidas entre locales" detalle="La venta es del local que la pidió; la prenda sale del otro.">
          <ul className="divide-y divide-linea">
            {pedidas.visibles.map((p) => (
              <li key={p.numero} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0">
                <MiniPrenda prenda={buscarPrenda(base, p.prendaId)}>Talle {p.talle}, {p.numero}<br /><Lugar id={p.origen} /> a <Lugar id={p.local} /></MiniPrenda>
                <span className="text-right text-[13px] font-medium">{ESTADOS_PEDIDO_LOCAL[p.estado]}<span className="block font-normal text-humo">{cuando(p.historial.at(-1).fecha)}</span></span>
              </li>
            ))}
          </ul>
          <Paginas {...pedidas} de="pedidos" />
        </Caja>
      </div>
      {creando && <Nuevo alCerrar={() => setCreando(false)} />}
    </>
  )
}

function Nuevo({ alCerrar }) {
  const { base, ejecutar } = useSistema()
  const [desde, setDesde] = useState('deposito')
  const [hasta, setHasta] = useState('minorista-1')
  const [cantidades, setCantidades] = useState({})
  const conStock = base.prendas.map((prenda) => ({ prenda, talles: prenda.talles.map((t) => [t, existencia(base, desde, prenda.id, t).disponible]).filter(([, n]) => n > 0) })).filter((x) => x.talles.length)
  const paginas = usePaginas(conStock, { clave: desde })
  const items = Object.entries(cantidades).filter(([, n]) => n > 0).map(([clave, n]) => { const [prendaId, talle] = clave.split('|'); return { prendaId, talle, cantidad: Number(n) } })
  const total = items.reduce((s, i) => s + i.cantidad, 0)

  return (
    <Modal titulo="Mandar mercadería" alCerrar={alCerrar} ancho="max-w-2xl">
      <form onSubmit={(e) => { e.preventDefault(); if (ejecutar(crearTraslado, { desde, hasta, items }, (r) => `Traslado ${r.numero} creado.`).ok) alCerrar() }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Sale de"><select className="campo" value={desde} onChange={(e) => { setDesde(e.target.value); setCantidades({}); if (e.target.value === hasta) setHasta(UBICACIONES.find((u) => u.id !== e.target.value).id) }}>{UBICACIONES.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select></Campo>
          <Campo etiqueta="Va a"><select className="campo" value={hasta} onChange={(e) => setHasta(e.target.value)}>{UBICACIONES.filter((u) => u.id !== desde).map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select></Campo>
        </div>
        <ul className="mt-5 divide-y divide-linea">
          {paginas.visibles.map(({ prenda, talles }) => (
            <li key={prenda.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <MiniPrenda prenda={prenda} className="h-14 w-11">{prenda.color.nombre}</MiniPrenda>
              <span className="flex flex-wrap gap-2">
                {talles.map(([t, n]) => {
                  const clave = `${prenda.id}|${t}`
                  return (
                    <label key={t} className="text-center text-[12px] text-humo">{t} (hay {n})
                      <input type="number" min="0" max={n} placeholder="0" className="campo mt-1 block w-20 px-2 py-2 text-center" value={cantidades[clave] ?? ''} onChange={(e) => setCantidades({ ...cantidades, [clave]: e.target.value })} />
                    </label>
                  )
                })}
              </span>
            </li>
          ))}
        </ul>
        <Paginas {...paginas} de="prendas" />
        <button type="submit" className="boton sticky bottom-0 mt-4 w-full" disabled={!total}>{total ? `Mandar ${total} ${total === 1 ? 'prenda' : 'prendas'} a ${ubicacion(hasta).corto}` : 'Elegí qué mandar'}</button>
      </form>
    </Modal>
  )
}
