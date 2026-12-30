// Cobro simple: abrir caja, anotar lo que se vende y cerrar. Pensado para quien
// nunca uso un sistema: letra grande, pocas cosas por pantalla y nada de codigos.
import { useEffect, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router'
import { hacerCobro, pedirQueNoSeBorre, useCobro } from '../estado/cobro.js'
import { diaYHora } from '../servicios/fechas.js'
import { pesos } from '../servicios/precios.js'
import { abrirJornada, cerrarJornada, jornadaAbierta, resumenJornada } from '../servicios/cobro.js'
import { avisar } from '../sistema/avisos.js'
import { Aviso, Campo, Modal, Monto } from '../sistema/ui.jsx'
import Boleta from './Boleta.jsx'
import FormVenta from './FormVenta.jsx'
import Jornadas, { UnaJornada } from './Jornadas.jsx'
import { ListaVendido, Totales } from './Vendido.jsx'

export default function Cobro({ seccion = 'vender' }) {
  const { id } = useParams()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [seccion, id])
  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="bg-tinta text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 pt-3 sm:px-6">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Pikaras" className="mb-3 h-8 w-auto invert" />
          <nav className="flex gap-1 self-end" aria-label="Secciones">
            {[['/', 'Vender', true], ['/dias', 'Días anteriores', false]].map(([a, nombre, exacto]) => (
              <NavLink key={a} to={a} end={exacto} className={({ isActive }) => `rounded-t-xl px-4 py-3 text-[15px] font-medium ${isActive ? 'bg-neutral-50 text-black' : 'text-white/85 hover:text-white'}`}>{nombre}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 pt-6 pb-24 sm:px-6">
        {seccion === 'vender' ? <Vender /> : id ? <UnaJornada key={id} id={id} /> : <Jornadas />}
      </main>
      <Aviso />
    </div>
  )
}

function Vender() {
  const jornada = jornadaAbierta(useCobro())
  const [cerrando, setCerrando] = useState(false)
  const [boleta, setBoleta] = useState(null)
  if (!jornada) return <Abrir />
  const deOtroDia = new Date(jornada.apertura).toDateString() !== new Date().toDateString()
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px]"><strong className="font-semibold">Caja abierta</strong> <span className="text-humo">desde el {diaYHora(jornada.apertura)}, con {pesos(jornada.fondo)} de cambio</span></p>
        <button type="button" className="boton-borde" onClick={() => setCerrando(true)}>Cerrar caja</button>
      </div>
      {deOtroDia && <p className="mb-4 rounded-2xl bg-amber-100 px-4 py-3 text-[15px] text-amber-950">Esta caja quedó abierta de otro día. Cerrala y abrí una nueva para no mezclar las ventas.</p>}
      <FormVenta alVerBoleta={setBoleta} />
      <section className="mt-10">
        <h2 className="mb-4 text-2xl font-extrabold tracking-tight">Lo que se vendió</h2>
        <Totales jornada={jornada} />
        <div className="mt-4"><ListaVendido jornada={jornada} /></div>
      </section>
      {boleta && <Boleta numero={boleta} alCerrar={() => setBoleta(null)} />}
      {cerrando && <Cerrar jornada={jornada} alCerrar={() => setCerrando(false)} />}
    </>
  )
}

function Abrir() {
  const [fondo, setFondo] = useState('')
  function abrir(e) {
    e.preventDefault()
    const r = hacerCobro(abrirJornada, { fondo: fondo === '' ? NaN : fondo })
    if (!r.ok) return avisar(r.error, 'error')
    pedirQueNoSeBorre()
    avisar('Caja abierta. ¡Buenas ventas!')
  }
  return (
    <form onSubmit={abrir} className="mx-auto mt-6 max-w-md rounded-3xl border border-linea bg-white p-6 sm:mt-12 sm:p-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Abrir la caja</h1>
      <p className="mt-2 text-[15px] text-humo">Contá la plata que hay para dar vuelto y escribila acá. Si no hay, poné 0.</p>
      <Campo etiqueta="Cambio en efectivo" className="mt-6"><Monto valor={fondo} alCambiar={setFondo} className="py-4 text-xl font-semibold" /></Campo>
      <button type="submit" className="boton mt-5 w-full py-4 text-base">Abrir caja</button>
    </form>
  )
}

function Cerrar({ jornada, alCerrar }) {
  const navegar = useNavigate()
  const r = resumenJornada(jornada)
  function cerrar() {
    const hecho = hacerCobro(cerrarJornada)
    if (!hecho.ok) return avisar(hecho.error, 'error')
    avisar('Caja cerrada.')
    navegar(`/dias/${hecho.id}`)
  }
  return (
    <Modal titulo="Cerrar la caja" alCerrar={alCerrar}>
      <p className="text-[15px] text-humo">Se vendieron {r.prendas} {r.prendas === 1 ? 'prenda' : 'prendas'} por</p>
      <p className="text-4xl font-extrabold tracking-tight">{pesos(r.total)}</p>
      <dl className="mt-5 space-y-2 text-[15px]">
        <div className="flex justify-between gap-4"><dt>Por transferencia</dt><dd className="font-semibold tabular-nums">{pesos(r.transferencia)}</dd></div>
        <div className="flex justify-between gap-4"><dt>En efectivo</dt><dd className="font-semibold tabular-nums">{pesos(r.efectivo)}</dd></div>
        <div className="flex justify-between gap-4"><dt>Cambio con el que se abrió</dt><dd className="font-semibold tabular-nums">{pesos(jornada.fondo)}</dd></div>
        <div className="flex justify-between gap-4 border-t border-linea pt-3 text-lg font-semibold"><dt>Tiene que haber en el cajón</dt><dd className="tabular-nums">{pesos(r.enCajon)}</dd></div>
      </dl>
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <button type="button" className="boton-borde" onClick={alCerrar}>Seguir vendiendo</button>
        <button type="button" className="boton" onClick={cerrar}>Cerrar caja</button>
      </div>
    </Modal>
  )
}
