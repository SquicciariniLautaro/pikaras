// Ventas de este local y cambios. Un ticket de otro local tambien se puede
// cambiar aca: se busca por numero.
import { useState } from 'react'
import { Link } from 'react-router'
import { MEDIOS, nombreMedio } from '../../datos/locales.js'
import { pesos } from '../../servicios/precios.js'
import { diaYHora } from '../../servicios/fechas.js'
import { buscarPrenda, cambiar, existencia, precioDe } from '../../servicios/reglas.js'
import Paginas, { usePaginas } from '../../componentes/Paginas.jsx'
import { useSistema } from '../sesion.jsx'
import { Campo, Lugar, MiniPrenda, Modal, Opciones, Titulo, Vacio } from '../ui.jsx'

const TIPOS = { cambio: 'Cambio', devolucion: 'Devolución' }

export default function Ventas() {
  const { base, localId } = useSistema()
  const [buscado, setBuscado] = useState('')
  const [abierta, setAbierta] = useState(null)
  const texto = buscado.trim().toUpperCase()
  const todas = texto
    ? base.ventas.filter((v) => v.numero.includes(texto) || v.clienta?.toUpperCase().includes(texto))
    : base.ventas.filter((v) => v.canal === localId)
  const paginas = usePaginas(todas, { clave: texto })
  const venta = base.ventas.find((v) => v.numero === abierta)

  return (
    <>
      <Titulo detalle="Tocá una venta para reimprimir el ticket o hacer un cambio.">Ventas y cambios</Titulo>
      <input className="campo mb-4 max-w-md" type="search" value={buscado} onChange={(e) => setBuscado(e.target.value)} aria-label="Buscar ticket" placeholder="Número de ticket de cualquier local (V-1001)" />
      {todas.length === 0 ? <Vacio>No hay ventas con ese dato.</Vacio> : (
        <ul className="divide-y divide-linea rounded-2xl border border-linea bg-white">
          {paginas.visibles.map((v) => (
            <li key={v.numero}>
              <button type="button" onClick={() => setAbierta(v.numero)} className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm hover:bg-polvo/50">
                <span className="min-w-0">
                  <span className="font-semibold">{v.numero}</span>
                  {TIPOS[v.tipo] && <span className="ml-2 rounded-full bg-neutral-100 px-2 py-0.5 text-[12px]">{TIPOS[v.tipo]}</span>}
                  {v.anulada && <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-[12px] text-vino">Anulada</span>}
                  {texto && <span className="ml-2"><Lugar id={v.canal} /></span>}
                  <span className="block truncate text-[13px] text-humo">
                    {diaYHora(v.fecha)}, {v.items.filter((i) => i.cantidad > 0).map((i) => `${i.cantidad > 1 ? `${i.cantidad} ` : ''}${buscarPrenda(base, i.prendaId).nombre} ${i.talle}`).join(', ') || 'devolución'}
                  </span>
                </span>
                <span className="shrink-0 font-semibold">{pesos(v.total)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Paginas {...paginas} de="ventas" />
      {venta && <Detalle venta={venta} alCerrar={() => setAbierta(null)} />}
    </>
  )
}

function Detalle({ venta, alCerrar }) {
  const { base } = useSistema()
  const [indice, setIndice] = useState(null)
  if (indice !== null) return <Cambio venta={venta} indice={indice} alCerrar={alCerrar} />
  const pagos = Object.entries(venta.pagos).filter(([, n]) => n)
  return (
    <Modal titulo={`Ticket ${venta.numero}`} alCerrar={alCerrar}>
      <p className="text-sm text-humo">{diaYHora(venta.fecha)}, <Lugar id={venta.canal} />, atendió {venta.vendio}{venta.clienta && `, para ${venta.clienta}`}</p>
      <ul className="mt-4 space-y-3">
        {venta.items.map((i, n) => {
          const p = buscarPrenda(base, i.prendaId)
          const quedan = i.cantidad - (i.devueltas ?? 0)
          return (
            <li key={n} className="flex items-center justify-between gap-3">
              <MiniPrenda prenda={p}>
                Talle {i.talle}{i.cantidad > 1 && ` x${i.cantidad}`}, {i.cantidad < 0 ? 'devuelta' : pesos(i.precio * i.cantidad)}
                {i.origen !== venta.canal && i.cantidad > 0 && <><br />Salió de <Lugar id={i.origen} /></>}
              </MiniPrenda>
              {quedan > 0 && !venta.anulada && <button type="button" className="boton-borde shrink-0 px-4 py-2" onClick={() => setIndice(n)}>Cambiar</button>}
              {i.cantidad > 0 && quedan <= 0 && <span className="text-[13px] text-humo">Ya cambiada</span>}
            </li>
          )
        })}
      </ul>
      <dl className="mt-5 space-y-1 border-t border-linea pt-4 text-sm">
        {venta.descuento > 0 && <div className="flex justify-between"><dt className="text-humo">{venta.promo}</dt><dd>−{pesos(venta.descuento)}</dd></div>}
        {pagos.map(([m, n]) => <div key={m} className="flex justify-between"><dt className="text-humo">{nombreMedio(m)}</dt><dd>{pesos(n)}</dd></div>)}
        <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{pesos(venta.total)}</dd></div>
      </dl>
      <Link to={`/sistema/ticket/${venta.numero}`} className="boton-borde mt-5 w-full">Ver ticket</Link>
    </Modal>
  )
}

function Cambio({ venta, indice, alCerrar }) {
  const { base, localId, ejecutar } = useSistema()
  const item = venta.items[indice]
  const vieja = buscarPrenda(base, item.prendaId)
  const [modo, setModo] = useState('cambio')
  const [nuevaId, setNuevaId] = useState(vieja.id)
  const [talle, setTalle] = useState(null)
  const [medio, setMedio] = useState('efectivo')
  const nueva = buscarPrenda(base, nuevaId)
  const pagado = venta.bruto ? Math.round((item.precio * venta.total) / venta.bruto) : item.precio
  const valor = modo === 'devolucion' ? 0 : nuevaId === vieja.id ? pagado : precioDe(nueva, localId)
  const diferencia = valor - pagado

  function confirmar() {
    const r = ejecutar(cambiar, { localId, numero: venta.numero, indice, nueva: modo === 'cambio' ? { prendaId: nuevaId, talle } : null, medio },
      modo === 'cambio' ? 'Cambio hecho. El stock ya se actualizó.' : 'Devolución hecha.')
    if (r.ok) alCerrar()
  }

  return (
    <Modal titulo={`Cambio del ticket ${venta.numero}`} alCerrar={alCerrar}>
      <MiniPrenda prenda={vieja}>Devuelve talle {item.talle}. Pagó {pesos(pagado)}</MiniPrenda>
      <div className="mt-5"><Opciones etiqueta="Qué hace" valor={modo} alCambiar={setModo} opciones={[{ id: 'cambio', nombre: 'Se lleva otra' }, { id: 'devolucion', nombre: 'Devolver la plata' }]} /></div>
      {modo === 'cambio' && (
        <>
          <Campo etiqueta="Se lleva" className="mt-5">
            <select className="campo" value={nuevaId} onChange={(e) => { setNuevaId(e.target.value); setTalle(null) }}>
              {base.prendas.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.id === vieja.id ? ' (la misma, otro talle)' : ''}</option>)}
            </select>
          </Campo>
          <div className="mt-3">
            <Opciones etiqueta="Talle nuevo" valor={talle} alCambiar={setTalle}
              opciones={nueva.talles.map((t) => { const n = existencia(base, localId, nuevaId, t).disponible; return { id: t, nombre: `${t} (${n})`, apagada: n === 0 } })} />
          </div>
        </>
      )}
      <p className="mt-6 text-lg font-semibold">
        {diferencia === 0 ? 'No hay diferencia de precio' : diferencia > 0 ? `Tiene que pagar ${pesos(diferencia)}` : `Hay que devolverle ${pesos(-diferencia)}`}
      </p>
      {diferencia !== 0 && (
        <select className="campo mt-3" value={medio} onChange={(e) => setMedio(e.target.value)} aria-label="Medio de pago">{MEDIOS.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select>
      )}
      <button type="button" className="boton mt-5 w-full" disabled={modo === 'cambio' && !talle} onClick={confirmar}>{modo === 'cambio' ? 'Confirmar cambio' : 'Confirmar devolución'}</button>
    </Modal>
  )
}
