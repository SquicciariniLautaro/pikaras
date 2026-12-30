// Cuando aca no hay: se ve quien la tiene, se aparta al instante y se cobra en
// este local. La venta es nuestra; la prenda sale del otro.
import { useState } from 'react'
import { Link } from 'react-router'
import { esLocal, MEDIOS, UBICACIONES, ubicacion } from '../../datos/locales.js'
import { pesos } from '../../servicios/precios.js'
import { cajaAbierta, cotizar, existencia, pedirAOtroLocal } from '../../servicios/reglas.js'
import { IconoImprimir } from '../../componentes/Iconos.jsx'
import { useSistema } from '../sesion.jsx'
import { Campo, Lugar, MiniPrenda, Modal, Monto, Opciones } from '../ui.jsx'

export default function PedirAOtro({ prenda, talle: talleInicial, alCerrar }) {
  const { base, localId, ejecutar } = useSistema()
  const otros = UBICACIONES.filter((u) => u.id !== localId)
  const hay = (u, t) => existencia(base, u, prenda.id, t).disponible
  const [talle, setTalle] = useState(talleInicial ?? (prenda.talles.length === 1 ? prenda.talles[0] : null))
  const [origen, setOrigen] = useState(null)
  const [clienta, setClienta] = useState({ nombre: '', telefono: '' })
  const [entrega, setEntrega] = useState('traer')
  const [cobro, setCobro] = useState('todo')
  const [medio, setMedio] = useState('efectivo')
  const [sena, setSena] = useState('')
  const [listo, setListo] = useState(null)

  const elegido = origen && talle && hay(origen, talle) > 0 ? origen : null
  const { total } = cotizar(base, { canal: localId, items: [{ prendaId: prenda.id, talle: prenda.talles[0], cantidad: 1 }] })
  const cobra = cobro === 'todo' ? total : cobro === 'sena' ? Number(sena) || 0 : 0

  function pedir(e) {
    e.preventDefault()
    const r = ejecutar(pedirAOtroLocal, { localId, origen: elegido, prendaId: prenda.id, talle, clienta, cobro, medio, monto: Number(sena) || 0, entrega })
    if (r.ok) setListo(r)
  }

  if (listo) {
    return (
      <Modal titulo={`Pedido ${listo.numero} hecho`} alCerrar={alCerrar}>
        <MiniPrenda prenda={prenda}>Talle {talle}, apartada en {ubicacion(elegido ?? origen).nombre}</MiniPrenda>
        <p className="mt-4 text-sm">
          {entrega === 'retira'
            ? <>La clienta la busca en {ubicacion(origen).nombre} con el código <strong className="text-lg">{listo.codigo}</strong>. Está en el ticket.</>
            : <>A {ubicacion(origen).nombre} ya le llegó el aviso para mandarla. Cuando llegue, la marcás recibida en "Entre locales".</>}
        </p>
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <Link to={`/sistema/ticket/${listo.numero}`} className="boton-borde"><IconoImprimir className="size-[18px]" /> Comprobante</Link>
          <button type="button" className="boton" onClick={alCerrar}>Listo</button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal titulo="Buscar en otros locales" alCerrar={alCerrar} ancho="max-w-xl">
      <form onSubmit={pedir}>
        <MiniPrenda prenda={prenda}>{prenda.color.nombre}<br />{pesos(total)}</MiniPrenda>

        <p className="etiqueta-campo mt-5">Talle</p>
        <Opciones etiqueta="Talle" valor={talle} alCambiar={setTalle} opciones={prenda.talles.map((t) => ({ id: t, nombre: t }))} />

        {talle && (
          <>
            <p className="etiqueta-campo mt-5">¿Quién la tiene?</p>
            <ul className="space-y-2">
              {otros.map((u) => {
                const n = hay(u.id, talle)
                return (
                  <li key={u.id}>
                    <button type="button" disabled={n === 0} aria-pressed={elegido === u.id} onClick={() => { setOrigen(u.id); if (!esLocal(u.id)) setEntrega('traer') }}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm disabled:opacity-45 ${elegido === u.id ? 'border-tinta bg-polvo' : 'border-linea hover:border-tinta'}`}>
                      <Lugar id={u.id} className="font-medium" /><span>{n === 0 ? 'No tiene' : `Tiene ${n}`}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        {elegido && (
          <div className="animate-entrar">
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Campo etiqueta="Nombre de la clienta"><input className="campo" autoComplete="off" value={clienta.nombre} onChange={(e) => setClienta({ ...clienta, nombre: e.target.value })} /></Campo>
              <Campo etiqueta="WhatsApp"><input className="campo" type="tel" autoComplete="off" placeholder="388 15 412 3456" value={clienta.telefono} onChange={(e) => setClienta({ ...clienta, telefono: e.target.value })} /></Campo>
            </div>
            <p className="etiqueta-campo mt-5">¿Cómo la recibe?</p>
            <Opciones etiqueta="Entrega" valor={entrega} alCambiar={(v) => { setEntrega(v); if (v === 'retira') setCobro('todo') }}
              opciones={[{ id: 'traer', nombre: 'La traen a este local' }, { id: 'retira', nombre: `La busca en ${ubicacion(elegido).corto}`, apagada: !esLocal(elegido) }]} />
            <p className="etiqueta-campo mt-5">¿Cuánto deja pago?</p>
            <Opciones etiqueta="Cobro" valor={cobro} alCambiar={setCobro}
              opciones={[{ id: 'todo', nombre: 'Todo' }, { id: 'sena', nombre: 'Una seña', apagada: entrega === 'retira' }, { id: 'nada', nombre: 'Nada, solo apartar', apagada: entrega === 'retira' }]} />
            {cobro !== 'nada' && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {cobro === 'sena' && <Campo etiqueta="Seña"><Monto valor={sena} alCambiar={setSena} /></Campo>}
                <Campo etiqueta="Paga con">
                  <select className="campo" value={medio} onChange={(e) => setMedio(e.target.value)}>{MEDIOS.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select>
                </Campo>
              </div>
            )}
            {cobro !== 'nada' && !cajaAbierta(base, localId) && <p className="mt-3 text-sm font-medium text-labial">Para cobrar, primero abrí la caja.</p>}
            <button type="submit" className="boton mt-6 w-full py-4">{cobra ? `Cobrar ${pesos(cobra)} y pedirla` : 'Apartar y pedirla'}</button>
            <p className="mt-2 text-center text-[12px] text-humo">Queda apartada al instante: nadie más la puede vender.</p>
          </div>
        )}
      </form>
    </Modal>
  )
}
