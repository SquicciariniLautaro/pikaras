// Los dias anteriores, el detalle de cada uno y las copias en archivo.
import { Link } from 'react-router'
import { recuperarCopia, useCobro } from '../estado/cobro.js'
import { diaYHora } from '../servicios/fechas.js'
import { pesos } from '../servicios/precios.js'
import { leerCopia, planillaDe, resumenJornada } from '../servicios/cobro.js'
import Paginas, { usePaginas } from '../componentes/Paginas.jsx'
import { avisar } from '../sistema/avisos.js'
import { Vacio } from '../sistema/ui.jsx'
import { hora, ListaVendido, PorProducto, Totales } from './Vendido.jsx'

const dia = (f) => {
  const t = new Date(f).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
  return t[0].toUpperCase() + t.slice(1)
}
// Fecha local para el nombre del archivo: 2026-12-30.
const paraArchivo = (f) => new Date(f).toLocaleDateString('sv-SE')

function descargar(nombre, contenido, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function guardarCopia(base) {
  descargar(`pikaras-ventas-${paraArchivo(new Date())}.json`, JSON.stringify(base), 'application/json')
}

export default function Jornadas() {
  const base = useCobro()
  const paginas = usePaginas([...base.jornadas].reverse(), { por: 15 })
  return (
    <>
      <h1 className="mb-4 text-3xl font-extrabold tracking-tight">Días anteriores</h1>
      {base.jornadas.length === 0 ? <Vacio>Cuando abras la caja por primera vez, el día aparece acá.</Vacio> : (
        <ul className="divide-y divide-linea overflow-hidden rounded-3xl border border-linea bg-white">
          {paginas.visibles.map((j) => {
            const r = resumenJornada(j)
            return (
              <li key={j.id}>
                <Link to={`/dias/${j.id}`} className="flex items-center justify-between gap-4 px-4 py-4 hover:bg-polvo/50 sm:px-6">
                  <span className="min-w-0">
                    <span className="block text-base font-semibold">{dia(j.apertura)}</span>
                    <span className="block text-sm text-humo">{r.prendas} {r.prendas === 1 ? 'prenda' : 'prendas'}, {j.cierre ? `de ${hora(j.apertura)} a ${hora(j.cierre)}` : `caja abierta desde las ${hora(j.apertura)}`}</span>
                  </span>
                  <span className="shrink-0 text-lg font-semibold tabular-nums">{pesos(r.total)}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <Paginas {...paginas} de="días" />
      <Copias base={base} />
    </>
  )
}

function Copias({ base }) {
  async function recuperar(e) {
    const campo = e.target
    const archivo = campo.files[0]
    if (!archivo) return
    try {
      const datos = leerCopia(await archivo.text())
      const ventas = (b) => b.jornadas.reduce((s, j) => s + j.ventas.length, 0)
      if (!confirm(`La copia tiene ${ventas(datos)} ventas. Va a reemplazar todo lo que hay en este aparato (${ventas(base)} ventas). ¿Seguir?`)) return
      const r = recuperarCopia(datos)
      avisar(r.ok ? 'Copia recuperada.' : r.error, r.ok ? 'ok' : 'error')
    } catch (error) {
      avisar(error.message, 'error')
    } finally {
      campo.value = ''
    }
  }
  return (
    <section className="mt-12 rounded-3xl bg-polvo p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Copia de seguridad</h2>
      <p className="mt-1 max-w-2xl text-[15px] text-humo">Las ventas se guardan solo en este aparato y en este navegador. Si se borran los datos del navegador, se pierden: guardá una copia al cerrar cada día y mandátela por WhatsApp o mail.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="boton" disabled={!base.jornadas.length} onClick={() => guardarCopia(base)}>Guardar copia</button>
        <label className="boton-borde cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2">Recuperar una copia<input type="file" accept=".json,application/json" className="sr-only" onChange={recuperar} /></label>
      </div>
    </section>
  )
}

export function UnaJornada({ id }) {
  const base = useCobro()
  const jornada = base.jornadas.find((j) => j.id === id)
  if (!jornada) return <Vacio>No existe ese día en este aparato. <Link to="/dias" className="underline underline-offset-4">Ver los días</Link></Vacio>
  const { enCajon } = resumenJornada(jornada)
  return (
    <>
      <Link to="/dias" className="text-[15px] underline underline-offset-4">Todos los días</Link>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{dia(jornada.apertura)}</h1>
      <p className="mt-1 mb-5 text-[15px] text-humo">
        {jornada.cierre ? `Abrió ${diaYHora(jornada.apertura)} y cerró ${diaYHora(jornada.cierre)}.` : 'La caja sigue abierta.'} Con los {pesos(jornada.fondo)} de cambio, en el cajón {jornada.cierre ? 'tenía' : 'tiene'} que haber <strong className="font-semibold text-tinta">{pesos(enCajon)}</strong>.
      </p>
      <Totales jornada={jornada} />
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="boton" onClick={() => guardarCopia(base)}>Guardar copia</button>
        <button type="button" className="boton-borde" onClick={() => descargar(`pikaras-${paraArchivo(jornada.apertura)}.csv`, planillaDe(jornada), 'text/csv;charset=utf-8')}>Bajar para Excel</button>
      </div>
      <h2 className="mt-10 mb-4 text-2xl font-extrabold tracking-tight">Cuánto salió de cada prenda</h2>
      <PorProducto jornada={jornada} />
      <h2 className="mt-10 mb-4 text-2xl font-extrabold tracking-tight">Venta por venta</h2>
      <ListaVendido jornada={jornada} />
    </>
  )
}
