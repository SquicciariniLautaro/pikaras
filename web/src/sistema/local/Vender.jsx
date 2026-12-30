// Punto de venta. Se busca por nombre o con la pistola (codigo + Enter); al tocar
// un talle va al ticket, y si aca no hay se pide a otro local.
import { useState } from 'react'
import { Link } from 'react-router'
import { MEDIOS, UBICACIONES } from '../../datos/locales.js'
import { pesos } from '../../servicios/precios.js'
import { cajaAbierta, cotizar, disponibleEn, existencia, precioDe, vender } from '../../servicios/reglas.js'
import Cantidad from '../../componentes/Cantidad.jsx'
import { IconoBuscar, IconoImprimir } from '../../componentes/Iconos.jsx'
import { urlFoto } from '../../componentes/foto.js'
import Paginas, { usePaginas } from '../../componentes/Paginas.jsx'
import { avisar } from '../avisos.js'
import { useSistema } from '../sesion.jsx'
import { Campo, MiniPrenda, Modal, Monto, Opciones } from '../ui.jsx'
import AbrirCaja from './AbrirCaja.jsx'
import PedirAOtro from './PedirAOtro.jsx'

const sinTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function Vender() {
  const { base, localId } = useSistema()
  const [buscado, setBuscado] = useState('')
  const [items, setItems] = useState([])
  const [pidiendo, setPidiendo] = useState(null)
  const [hecha, setHecha] = useState(null)
  const caja = cajaAbierta(base, localId)

  const lista = base.prendas.filter((p) => sinTildes(`${p.nombre} ${p.color.nombre} ${p.codigo}`).includes(sinTildes(buscado.trim())))
  const paginas = usePaginas(lista, { clave: buscado })

  function agregar(prenda, talle) {
    const hay = existencia(base, localId, prenda.id, talle).disponible
    const puesto = items.find((i) => i.prendaId === prenda.id && i.talle === talle)
    if (hay === 0) return setPidiendo({ prenda, talle })
    if (puesto && puesto.cantidad >= hay) return avisar(`Acá solo hay ${hay} en talle ${talle}.`, 'error')
    setItems(puesto
      ? items.map((i) => (i === puesto ? { ...i, cantidad: i.cantidad + 1 } : i))
      : [...items, { prendaId: prenda.id, talle, cantidad: 1 }])
  }

  // La pistola escribe el codigo de la etiqueta (0103-M) y aprieta Enter.
  function conEnter(e) {
    e.preventDefault()
    const [codigo, talle] = buscado.trim().split('-')
    const prenda = base.prendas.find((p) => p.codigo === codigo)
    const elTalle = prenda?.talles.find((t) => sinTildes(t) === sinTildes(talle ?? ''))
    if (prenda && elTalle) {
      agregar(prenda, elTalle)
      setBuscado('')
    } else if (lista.length === 0) avisar('No hay ninguna prenda con ese nombre o código.', 'error')
  }

  return (
    <>
      {!caja && <div className="mb-6"><AbrirCaja /></div>}
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <form onSubmit={conEnter} className="relative">
            <IconoBuscar className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-humo" />
            <input className="campo pl-11" type="search" value={buscado} onChange={(e) => setBuscado(e.target.value)} aria-label="Buscar prenda" placeholder="Nombre, color o código de la etiqueta" />
          </form>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {paginas.visibles.map((p) => <PrendaDeVenta key={p.id} prenda={p} alElegir={(t) => agregar(p, t)} alBuscar={() => setPidiendo({ prenda: p, talle: null })} />)}
          </ul>
          <Paginas {...paginas} de="prendas" />
          {lista.length === 0 && <p className="py-12 text-center text-sm text-humo">No hay prendas que coincidan con "{buscado}".</p>}
        </div>
        <Ticket items={items} setItems={setItems} abierta={Boolean(caja)} alVender={setHecha} />
      </div>

      {/* En el celular el ticket queda abajo de todo: este boton lleva hasta ahi. */}
      {items.length > 0 && (
        <button type="button" className="boton fixed inset-x-4 bottom-4 z-20 py-4 shadow-xl lg:hidden" onClick={() => document.getElementById('ticket').scrollIntoView({ block: 'start' })}>
          Ver ticket ({items.reduce((s, i) => s + i.cantidad, 0)}), {pesos(cotizar(base, { canal: localId, items }).total)}
        </button>
      )}
      {pidiendo && <PedirAOtro {...pidiendo} alCerrar={() => setPidiendo(null)} />}
      {hecha && (
        <Modal titulo={`Venta ${hecha.numero} lista`} alCerrar={() => setHecha(null)}>
          <p className="text-3xl font-extrabold tracking-tight">{pesos(hecha.total)}</p>
          {hecha.vuelto > 0 && <p className="mt-2 text-lg">Vuelto: <strong>{pesos(hecha.vuelto)}</strong></p>}
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <Link to={`/sistema/ticket/${hecha.numero}`} className="boton-borde"><IconoImprimir className="size-[18px]" /> Ticket</Link>
            <button type="button" className="boton" onClick={() => setHecha(null)}>Nueva venta</button>
          </div>
        </Modal>
      )}
    </>
  )
}

function PrendaDeVenta({ prenda, alElegir, alBuscar }) {
  const { base, localId } = useSistema()
  const afuera = UBICACIONES.filter((u) => u.id !== localId).reduce((s, u) => s + disponibleEn(base, u.id, prenda.id), 0)
  return (
    <li className="flex gap-3 rounded-2xl border border-linea bg-white p-3">
      <img src={urlFoto(prenda.foto)} alt="" loading="lazy" className="h-32 w-22 shrink-0 rounded-xl object-cover object-[50%_35%]" />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="leading-tight font-semibold">{prenda.nombre}</p>
        <p className="text-[12px] text-humo">{prenda.color.nombre}, cód. {prenda.codigo}</p>
        <p className="mt-0.5 font-semibold">{pesos(precioDe(prenda, localId))}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {prenda.talles.map((t) => {
            const n = existencia(base, localId, prenda.id, t).disponible
            return (
              <button key={t} type="button" onClick={() => alElegir(t)} aria-label={n ? `Agregar talle ${t}, hay ${n}` : `Talle ${t} sin stock acá, pedir a otro local`}
                className={`min-h-10 rounded-xl border px-3 text-[13px] ${n ? 'border-linea hover:border-tinta' : 'border-dashed border-neutral-400 text-humo hover:border-tinta'}`}>
                {t} <strong className="font-semibold">{n}</strong>
              </button>
            )
          })}
        </div>
        <button type="button" onClick={alBuscar} className="mt-auto pt-2 text-left text-[12px] text-humo underline underline-offset-4 hover:text-tinta">
          {afuera ? `Hay ${afuera} en otros lugares` : 'No hay en otros lugares'}
        </button>
      </div>
    </li>
  )
}

function Ticket({ items, setItems, abierta, alVender }) {
  const { base, localId, ejecutar } = useSistema()
  const [codigo, setCodigo] = useState('')
  const [medio, setMedio] = useState('efectivo')
  const [segundo, setSegundo] = useState('transferencia')
  const [primeraParte, setPrimeraParte] = useState('')
  const [recibido, setRecibido] = useState('')
  const dividido = medio === 'dividido'

  const c = cotizar(base, { canal: localId, items, codigo })
  const pagos = dividido
    ? { efectivo: Number(primeraParte) || 0, [segundo]: c.total - (Number(primeraParte) || 0) }
    : { [medio]: c.total }
  const enEfectivo = pagos.efectivo ?? 0
  const vuelto = recibido === '' ? 0 : recibido - enEfectivo

  function cobrar() {
    if (recibido !== '' && vuelto < 0) return avisar('Lo que te dio no alcanza.', 'error')
    const r = ejecutar(vender, { localId, items, pagos, codigo })
    if (!r.ok) return
    alVender({ numero: r.numero, total: c.total, vuelto })
    setItems([])
    setCodigo('')
    setMedio('efectivo')
    setPrimeraParte('')
    setRecibido('')
  }

  return (
    <aside id="ticket" className="lg:sticky lg:top-4 lg:self-start">
      <div className="rounded-3xl border border-linea bg-white p-5">
        <h2 className="text-lg font-semibold">Ticket</h2>
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-humo">Tocá un talle para agregarlo.</p>
        ) : (
          <>
            <ul className="mt-3 divide-y divide-linea">
              {c.items.map((i) => (
                <li key={i.prendaId + i.talle} className="flex items-center justify-between gap-2 py-3">
                  <MiniPrenda prenda={i.prenda} className="h-14 w-11">Talle {i.talle}<br />{pesos(i.precio * i.cantidad)}</MiniPrenda>
                  <Cantidad valor={i.cantidad} maximo={existencia(base, localId, i.prendaId, i.talle).disponible}
                    alCambiar={(n) => setItems(items.map((x) => (x.prendaId === i.prendaId && x.talle === i.talle ? { ...x, cantidad: n } : x)).filter((x) => x.cantidad > 0))} />
                </li>
              ))}
            </ul>
            <Campo etiqueta="Cupón (opcional)" className="mt-2"><input className="campo uppercase" value={codigo} onChange={(e) => setCodigo(e.target.value)} /></Campo>
            {c.promo && (
              <div className="mt-3 flex justify-between gap-3 text-sm text-vino"><span>{c.promo.nombre}</span><span className="font-medium">−{pesos(c.descuento)}</span></div>
            )}
            <div className="mt-3 flex items-baseline justify-between border-t border-linea pt-3">
              <span className="font-semibold">Total</span>
              <span className="text-3xl font-extrabold tracking-tight">{pesos(c.total)}</span>
            </div>
            <div className="mt-4"><Opciones etiqueta="Medio de pago" valor={medio} alCambiar={setMedio} opciones={[...MEDIOS, { id: 'dividido', nombre: 'Dos medios' }]} /></div>
            {dividido && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Campo etiqueta="En efectivo"><Monto valor={primeraParte} alCambiar={(n) => setPrimeraParte(n === '' ? '' : Math.min(n, c.total))} /></Campo>
                <Campo etiqueta={`El resto, ${pesos(pagos[segundo])}`}>
                  <select className="campo" value={segundo} onChange={(e) => setSegundo(e.target.value)}>
                    {MEDIOS.filter((m) => m.id !== 'efectivo').map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                  </select>
                </Campo>
              </div>
            )}
            {enEfectivo > 0 && (
              <Campo etiqueta="¿Con cuánto paga? (opcional)" className="mt-3" ayuda={vuelto > 0 ? `Vuelto: ${pesos(vuelto)}` : null}><Monto valor={recibido} alCambiar={setRecibido} /></Campo>
            )}
            <button type="button" className="boton mt-4 w-full py-4 text-[15px]" onClick={cobrar} disabled={!abierta}>
              {abierta ? `Cobrar ${pesos(c.total)}` : 'Abrí la caja para cobrar'}
            </button>
          </>
        )}
      </div>
    </aside>
  )
}
