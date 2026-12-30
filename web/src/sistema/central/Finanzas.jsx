import { useState } from 'react'
import { CANALES, nombreMedio, ubicacion } from '../../datos/locales.js'
import { cuando } from '../../servicios/fechas.js'
import { cuentasEntreLocales, haceDias, masVendidas, porDia, resumen, sinVender } from '../../servicios/finanzas.js'
import { pesos } from '../../servicios/precios.js'
import { agregarGasto, arreglarCuenta } from '../../servicios/reglas.js'
import Paginas, { usePaginas } from '../../componentes/Paginas.jsx'
import { useSistema } from '../sesion.jsx'
import { Caja, Campo, Lugar, MiniPrenda, Monto, Opciones, Titulo } from '../ui.jsx'
import GraficoVentas from './GraficoVentas.jsx'

export default function Finanzas() {
  const { base, ejecutar } = useSistema()
  const [dias, setDias] = useState(30)
  const desde = haceDias(dias)
  const r = resumen(base, desde)
  const saldos = cuentasEntreLocales(base)
  const parada = sinVender(base, 30)
  const paradas = usePaginas(parada)
  const vendidas = masVendidas(base, desde).slice(0, 6)

  return (
    <>
      <Titulo derecha={<Opciones etiqueta="Período" valor={dias} alCambiar={setDias} opciones={[{ id: 1, nombre: 'Hoy' }, { id: 7, nombre: '7 días' }, { id: 30, nombre: '30 días' }]} />}>Finanzas</Titulo>

      <section className="grid gap-px overflow-hidden rounded-3xl border border-linea bg-linea sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="bg-white p-5"><p className="text-sm">Ganancia</p><p className={`mt-1 text-4xl font-extrabold tracking-tight ${r.total.ganancia < 0 ? 'text-labial' : ''}`}>{pesos(r.total.ganancia)}</p><p className="mt-1 text-[13px] text-humo">Lo vendido menos el costo y los gastos</p></div>
        {[['Vendido', r.total.vendido], ['Costo de la ropa', r.total.costo], ['Gastos', r.total.gasto]].map(([n, v]) => (
          <div key={n} className="bg-white p-5"><p className="text-sm">{n}</p><p className="mt-1 text-xl font-semibold">{pesos(v)}</p></div>
        ))}
      </section>

      <Caja titulo="Por local" className="mt-4">
        <ul className="divide-y divide-linea md:hidden">
          {r.porCanal.map((c) => (
            <li key={c.id} className="py-3 text-sm first:pt-0">
              <p className="flex justify-between font-semibold"><Lugar id={c.id} /><span>{pesos(c.ganancia)}</span></p>
              <p className="mt-1 text-[13px] text-humo">Vendió {pesos(c.vendido)}, costo {pesos(c.costo)}, gastos {pesos(c.gasto)}</p>
            </li>
          ))}
        </ul>
        <table className="hidden w-full text-right text-sm tabular-nums md:table">
          <thead><tr className="text-[13px] text-humo"><th className="pb-2 text-left font-medium">Local</th>{['Ventas', 'Prendas', 'Vendido', 'Costo', 'Gastos', 'Ganancia'].map((t) => <th key={t} className="pb-2 font-medium">{t}</th>)}</tr></thead>
          <tbody>
            {r.porCanal.map((c) => (
              <tr key={c.id} className="border-t border-linea"><th className="py-2.5 text-left font-medium"><Lugar id={c.id} /></th><td>{c.ventas}</td><td>{c.unidades}</td><td>{pesos(c.vendido)}</td><td>{pesos(c.costo)}</td><td>{pesos(c.gasto)}</td><td className="font-semibold">{pesos(c.ganancia)}</td></tr>
            ))}
          </tbody>
        </table>
      </Caja>

      {dias > 1 && <Caja titulo={`Ventas de los últimos ${dias} días`} className="mt-4"><GraficoVentas key={dias} dias={porDia(base, dias)} /></Caja>}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <Caja titulo="Cuentas entre locales" detalle="Cuando un local vende una prenda que puso otro, le debe el precio mayorista de esa prenda. Lo del depósito no se cobra.">
          {saldos.length === 0 ? <p className="text-sm text-humo">Están todos al día.</p> : (
            <ul className="divide-y divide-linea">
              {saldos.map((s) => (
                <li key={s.debe + s.aQuien} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm first:pt-0">
                  <span className="flex flex-wrap items-center gap-x-1.5"><Lugar id={s.debe} /> le debe a <Lugar id={s.aQuien} /></span>
                  <span className="flex items-center gap-3"><strong className="font-semibold">{pesos(s.monto)}</strong>
                    <button type="button" className="boton-borde px-4 py-2" onClick={() => { if (confirm(`¿${ubicacion(s.debe).corto} ya le pagó ${pesos(s.monto)} a ${ubicacion(s.aQuien).corto}?`)) ejecutar(arreglarCuenta, s, 'Cuenta arreglada.') }}>Ya se arregló</button></span>
                </li>
              ))}
            </ul>
          )}
        </Caja>

        <Caja titulo="Lo que más se vende">
          <ol className="space-y-3">{vendidas.map((v) => (
            <li key={v.prenda.id} className="flex items-center justify-between gap-3"><MiniPrenda prenda={v.prenda} className="h-14 w-11">{pesos(v.vendido)}</MiniPrenda><span className="shrink-0 text-sm font-semibold">{v.unidades} u.</span></li>
          ))}</ol>
          {vendidas.length === 0 && <p className="text-sm text-humo">Todavía no hay ventas en este período.</p>}
        </Caja>

        <Caja titulo="Plata parada" detalle="Prendas con stock que no se vendieron en 30 días. Son buenas candidatas para una promo.">
          {parada.length === 0 && <p className="text-sm text-humo">Todo se está moviendo.</p>}
          <ul className="space-y-3">{paradas.visibles.map((x) => (
            <li key={x.prenda.id} className="flex items-center justify-between gap-3"><MiniPrenda prenda={x.prenda} className="h-14 w-11">{x.unidades} en stock</MiniPrenda><span className="shrink-0 text-sm font-semibold">{pesos(x.costo)}</span></li>
          ))}</ul>
          <Paginas {...paradas} de="prendas" />
        </Caja>

        <Caja titulo="Cómo pagaron">
          <dl className="space-y-2 text-sm">{Object.entries(r.medios).filter(([, n]) => n).sort((a, z) => z[1] - a[1]).map(([m, n]) => (
            <div key={m} className="flex justify-between"><dt>{nombreMedio(m)}</dt><dd>{pesos(n)} <span className="text-humo">({Math.round((n / r.total.vendido) * 100)}%)</span></dd></div>
          ))}</dl>
        </Caja>

        <Gastos desde={desde} />
      </div>
    </>
  )
}

function Gastos({ desde }) {
  const { base, ejecutar } = useSistema()
  const [d, setD] = useState({ canal: 'mayorista', concepto: '', monto: '' })
  const lista = base.gastos.filter((g) => new Date(g.fecha) >= desde).sort((a, z) => new Date(z.fecha) - new Date(a.fecha))
  const paginas = usePaginas(lista)
  return (
    <Caja titulo="Gastos" detalle="Alquiler, sueldos, luz. Los que se pagan con la caja de un local entran solos.">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (ejecutar(agregarGasto, { ...d, monto: Number(d.monto) }, 'Gasto anotado.').ok) setD({ ...d, concepto: '', monto: '' }) }}>
        <Campo etiqueta="Concepto"><input className="campo" value={d.concepto} onChange={(e) => setD({ ...d, concepto: e.target.value })} /></Campo>
        <Campo etiqueta="Monto"><Monto valor={d.monto} alCambiar={(monto) => setD({ ...d, monto })} /></Campo>
        <Campo etiqueta="De quién es"><select className="campo" value={d.canal} onChange={(e) => setD({ ...d, canal: e.target.value })}>{CANALES.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Campo>
        <button type="submit" className="boton self-end">Anotar gasto</button>
      </form>
      <ul className="mt-4 divide-y divide-linea border-t border-linea text-sm">
        {paginas.visibles.map((g) => <li key={g.id} className="flex justify-between gap-3 py-2.5"><span>{g.concepto}<span className="block text-[13px] text-humo"><Lugar id={g.canal} />, {cuando(g.fecha)}{g.deCaja && ', de la caja'}</span></span><span className="shrink-0 font-medium">{pesos(g.monto)}</span></li>)}
      </ul>
      <Paginas {...paginas} de="gastos" />
    </Caja>
  )
}
