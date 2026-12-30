// Ventas por dia, apiladas por local. Al pasar el mouse, tocar o recorrer con el
// teclado se ve el detalle del dia; los mismos numeros estan en la tabla de abajo.
import { useState } from 'react'
import { CANALES } from '../../datos/locales.js'
import { pesos, pesosCorto } from '../../servicios/precios.js'
import { Lugar } from '../ui.jsx'

const ALTO = 200

// Tope redondo del eje: 1, 2, 2,5 o 5 por una potencia de 10.
function tope(maximo) {
  if (maximo <= 0) return 1000
  const potencia = 10 ** Math.floor(Math.log10(maximo))
  return [1, 2, 2.5, 5, 10].map((n) => n * potencia).find((n) => n >= maximo)
}

const dia = (f) => f.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })

export default function GraficoVentas({ dias }) {
  const [elegido, setElegido] = useState(null)
  const maximo = tope(Math.max(...dias.map((d) => d.total)))
  const cadaCuanto = Math.ceil(dias.length / 6)
  const d = elegido === null ? null : dias[elegido]

  return (
    <div>
      <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">{CANALES.map((c) => <li key={c.id}><Lugar id={c.id} /></li>)}</ul>
      <div className="flex gap-2">
        <div className="relative w-14 shrink-0 text-right text-[11px] text-humo tabular-nums" style={{ height: ALTO }} aria-hidden="true">
          {[1, 0.5, 0].map((n) => <span key={n} className="absolute right-0 -translate-y-1/2" style={{ top: ALTO * (1 - n) }}>{n ? pesosCorto(maximo * n) : '$ 0'}</span>)}
        </div>
        <div className="relative min-w-0 flex-1" onMouseLeave={() => setElegido(null)}>
          {[1, 0.5, 0].map((n) => <span key={n} className="absolute inset-x-0 h-px bg-linea" style={{ top: ALTO * (1 - n) }} aria-hidden="true" />)}
          <div className="relative flex" style={{ height: ALTO }}>
            {dias.map((x, i) => (
              <button key={i} type="button" onMouseEnter={() => setElegido(i)} onFocus={() => setElegido(i)} onClick={() => setElegido(i)} onBlur={() => setElegido(null)}
                aria-label={`${dia(x.fecha)}: ${pesos(x.total)}`} className={`flex h-full min-w-0 flex-1 flex-col-reverse items-center gap-[2px] rounded-t px-px ${elegido === i ? 'bg-black/5' : ''}`}>
                {CANALES.filter((c) => x.canales[c.id] > 0).map((c, k, visibles) => (
                  <span key={c.id} className={`block w-full max-w-6 ${k === visibles.length - 1 ? 'rounded-t-[4px]' : ''}`}
                    style={{ height: Math.max(2, (x.canales[c.id] / maximo) * ALTO - 2), background: c.color }} />
                ))}
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex text-[11px] text-humo" aria-hidden="true">
            {dias.map((x, i) => (
              <span key={i} className="relative h-4 min-w-0 flex-1">
                {(dias.length - 1 - i) % cadaCuanto === 0 && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{x.fecha.getDate()}/{x.fecha.getMonth() + 1}</span>}
              </span>
            ))}
          </div>
          {d && (
            <div className="pointer-events-none absolute top-0 z-10 w-52 rounded-xl border border-linea bg-white p-3 text-[13px] shadow-lg"
              style={elegido < dias.length / 2 ? { left: `calc(${((elegido + 1) / dias.length) * 100}% + 6px)` } : { right: `calc(${((dias.length - elegido) / dias.length) * 100}% + 6px)` }}>
              <p className="font-semibold">{dia(d.fecha)}</p>
              {CANALES.map((c) => <p key={c.id} className="mt-1 flex justify-between gap-2"><Lugar id={c.id} /><span>{pesos(d.canales[c.id])}</span></p>)}
              <p className="mt-2 flex justify-between border-t border-linea pt-2 font-semibold"><span>Total</span><span>{pesos(d.total)}</span></p>
            </div>
          )}
        </div>
      </div>
      <details className="mt-4 text-[13px]">
        <summary className="cursor-pointer text-humo">Ver los números en una tabla</summary>
        <div className="mt-2 max-h-72 overflow-auto">
          <table className="w-full text-right tabular-nums">
            <thead className="sticky top-0 bg-white text-humo"><tr><th className="py-1 text-left font-medium">Día</th>{CANALES.map((c) => <th key={c.id} className="px-2 font-medium">{c.corto}</th>)}<th className="font-medium">Total</th></tr></thead>
            <tbody>{[...dias].reverse().map((x, i) => (
              <tr key={i} className="border-t border-linea"><th className="py-1 text-left font-medium whitespace-nowrap">{dia(x.fecha)}</th>{CANALES.map((c) => <td key={c.id} className="px-2 whitespace-nowrap">{pesos(x.canales[c.id])}</td>)}<td className="font-semibold whitespace-nowrap">{pesos(x.total)}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
