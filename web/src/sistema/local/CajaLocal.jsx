// La caja de este local: es la pantalla principal, porque sin caja abierta no se
// vende. De aca se abre, se cuenta (arqueo), se saca o pone plata y se cierra.
import { useState } from 'react'
import { Link } from 'react-router'
import { MEDIOS, nombreMedio, ubicacion } from '../../datos/locales.js'
import { pesos } from '../../servicios/precios.js'
import { diaYHora } from '../../servicios/fechas.js'
import { cajaAbierta, controlesDeCaja, esAdministrador, moverCaja } from '../../servicios/reglas.js'
import Paginas, { usePaginas } from '../../componentes/Paginas.jsx'
import { ContarCaja, ControlesDeCaja, textoDiferencia } from '../Arqueo.jsx'
import { useSistema } from '../sesion.jsx'
import { Caja, Campo, Modal, Monto, Opciones, Titulo } from '../ui.jsx'
import AbrirCaja from './AbrirCaja.jsx'

export default function CajaLocal() {
  const { base, localId, quien } = useSistema()
  const [ventana, setVentana] = useState(null)
  const caja = cajaAbierta(base, localId)
  const cerrar = () => setVentana(null)

  return (
    <>
      <Titulo detalle="Es solo de este local. Las otras cajas no se ven desde acá.">Caja de {ubicacion(localId).corto}</Titulo>
      {caja ? <Abierta caja={caja} alTocar={setVentana} /> : <AbrirCaja />}
      {esAdministrador(base, quien) && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">Arqueos y cierres</h2>
          <ControlesDeCaja localId={localId} />
        </section>
      )}
      {ventana === 'arqueo' && <ContarCaja localId={localId} alCerrar={cerrar} />}
      {ventana === 'cierre' && <ContarCaja localId={localId} cierra alCerrar={cerrar} />}
      {ventana === 'efectivo' && <MoverEfectivo alCerrar={cerrar} />}
    </>
  )
}

function Abierta({ caja, alTocar }) {
  const { base, localId, quien } = useSistema()
  const cobros = usePaginas([...caja.cobros].reverse())
  const movimientos = usePaginas([...caja.movimientos].reverse())
  const total = (medio) => caja.cobros.filter((c) => c.medio === medio).reduce((s, c) => s + c.monto, 0)
  const ultimo = controlesDeCaja(base, quien, localId).find((c) => c.tipo === 'arqueo' && caja.arqueos.some((a) => a.id === c.id))

  return (
    <>
      <section className="rounded-3xl p-5 text-white sm:p-6" style={{ background: ubicacion(localId).fondo }}>
        <p className="text-sm text-white/85">Abierta {diaYHora(caja.apertura)} por {caja.abrio}, con {pesos(caja.fondo)} de cambio</p>
        <p className="mt-3 text-sm">Se cobraron</p>
        <p className="text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">{pesos(caja.cobros.reduce((s, c) => s + c.monto, 0))}</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          {MEDIOS.map((m) => <div key={m.id}><dt className="text-[13px] text-white/85">{m.nombre}</dt><dd className="font-semibold tabular-nums">{pesos(total(m.id))}</dd></div>)}
        </dl>
        <div className="mt-6 grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Link to={`/sistema/local/${localId}/vender`} className="grid min-h-12 place-items-center rounded-full bg-white px-3 text-center text-sm font-semibold text-black hover:bg-white/90">Vender</Link>
          {[['arqueo', 'Hacer arqueo'], ['efectivo', 'Sacar o poner plata'], ['cierre', 'Cerrar caja']].map(([id, nombre]) => (
            <button key={id} type="button" onClick={() => alTocar(id)} className="min-h-12 rounded-full border border-white/50 px-3 text-sm font-semibold hover:bg-white hover:text-black">{nombre}</button>
          ))}
        </div>
        {ultimo && <p className="mt-4 text-[13px] text-white/85">Último arqueo: {diaYHora(ultimo.fecha)}, {ultimo.quien}. {textoDiferencia(ultimo.diferencia)}.</p>}
      </section>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Caja titulo="Cobros">
          {caja.cobros.length === 0 ? <p className="text-sm text-humo">Todavía no se cobró nada.</p> : (
            <ul className="divide-y divide-linea">
              {cobros.visibles.map((c, i) => (
                <li key={i} className="flex justify-between gap-3 py-2.5 text-sm first:pt-0">
                  <span className="min-w-0">{c.concepto}<span className="block text-[13px] text-humo">{diaYHora(c.fecha)}, {nombreMedio(c.medio)}</span></span>
                  <span className={`shrink-0 font-medium tabular-nums ${c.monto < 0 ? 'text-labial' : ''}`}>{pesos(c.monto)}</span>
                </li>
              ))}
            </ul>
          )}
          <Paginas {...cobros} de="cobros" />
        </Caja>
        <Caja titulo="Plata que entró o salió">
          {caja.movimientos.length === 0 ? <p className="text-sm text-humo">Acá aparecen los gastos, los retiros y el cambio que se agrega.</p> : (
            <ul className="divide-y divide-linea">
              {movimientos.visibles.map((m, i) => (
                <li key={i} className="flex justify-between gap-3 py-2.5 text-sm first:pt-0">
                  <span className="min-w-0">{m.motivo}<span className="block text-[13px] text-humo">{m.tipo === 'gasto' ? 'Gasto' : m.tipo === 'retiro' ? 'Retiro' : 'Ingreso'}, {diaYHora(m.fecha)}, {m.quien}</span></span>
                  <span className="shrink-0 font-medium tabular-nums">{pesos(m.tipo === 'ingreso' ? m.monto : -m.monto)}</span>
                </li>
              ))}
            </ul>
          )}
          <Paginas {...movimientos} de="movimientos" />
        </Caja>
      </div>
    </>
  )
}

function MoverEfectivo({ alCerrar }) {
  const { localId, ejecutar } = useSistema()
  const [tipo, setTipo] = useState('gasto')
  const [monto, setMonto] = useState('')
  const [motivo, setMotivo] = useState('')
  function mover(e) {
    e.preventDefault()
    if (ejecutar(moverCaja, { localId, tipo, monto: Number(monto), motivo }, 'Anotado.').ok) alCerrar()
  }
  return (
    <Modal titulo="Sacar o poner plata" alCerrar={alCerrar}>
      <form onSubmit={mover} className="space-y-4">
        <Opciones etiqueta="Tipo" valor={tipo} alCambiar={setTipo} opciones={[{ id: 'gasto', nombre: 'Gasto' }, { id: 'retiro', nombre: 'Retiro' }, { id: 'ingreso', nombre: 'Ingreso' }]} />
        <Campo etiqueta="Monto"><Monto valor={monto} alCambiar={setMonto} /></Campo>
        <Campo etiqueta="¿Para qué?"><input className="campo" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder={tipo === 'gasto' ? 'Bolsas, limpieza' : tipo === 'retiro' ? 'Se lo lleva Facu' : 'Más cambio'} /></Campo>
        <button type="submit" className="boton w-full">Anotar</button>
      </form>
    </Modal>
  )
}
