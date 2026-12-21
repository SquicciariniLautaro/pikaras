import { useTienda } from '../estado/tienda.jsx'
import { CATEGORIAS } from '../datos/negocio.js'
import { pesos, stockTotal } from '../servicios/precios.js'
import { IconoMas, IconoMenos } from '../componentes/Iconos.jsx'

// Stock del deposito de la tienda online, por talle. Lo que se cambia aca se ve
// al instante en la tienda.
export default function Stock() {
  const { prendas, ajustarStock, cambiarPrecio } = useTienda()
  const unidades = prendas.reduce((s, p) => s + stockTotal(p), 0)
  const valor = prendas.reduce((s, p) => s + stockTotal(p) * p.precio, 0)

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-humo">
          {prendas.length} prendas publicadas, {unidades} unidades en el depósito ({pesos(valor)} a precio de lista).
        </p>
        <button type="button" className="boton" onClick={() => alert('En el sistema real se carga la prenda con sus fotos, precio, talles y stock.')}>
          Cargar prenda nueva
        </button>
      </div>

      <ul className="mt-5 grid gap-3 lg:grid-cols-2">
        {prendas.map((p) => {
          const total = stockTotal(p)
          return (
            <li key={p.id} className="flex gap-4 rounded-2xl border border-linea bg-white p-3">
              <img src={p.foto} alt="" className="h-28 w-20 shrink-0 rounded-lg object-cover object-[50%_35%]" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{p.nombre}</p>
                    <p className="text-[12px] text-humo">{CATEGORIAS.find((c) => c.id === p.categoria)?.nombre}, {p.color.nombre}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[12px] font-medium ${total === 0 ? 'bg-tinta text-white' : total <= 2 ? 'bg-rose-100 text-vino' : 'bg-neutral-100'}`}>
                    {total === 0 ? 'Sin stock' : `${total} u.`}
                  </span>
                </div>
                <label className="mt-2 flex items-center gap-2 text-[13px]">
                  <span className="text-humo">Precio</span>
                  <span className="relative">
                    <span className="absolute top-1/2 left-2.5 -translate-y-1/2 text-humo">$</span>
                    <input className="w-28 rounded-lg border border-linea py-1 pr-2 pl-6 outline-none focus:border-tinta" inputMode="numeric"
                      value={p.precio.toLocaleString('es-AR')} aria-label={`Precio de ${p.nombre}`}
                      onChange={(e) => cambiarPrecio(p.id, Number(e.target.value.replace(/\D/g, '')) || 0)} />
                  </span>
                </label>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {Object.entries(p.stock).map(([talle, n]) => (
                    <div key={talle} className={`flex items-center rounded-full border ${n === 0 ? 'border-dashed border-neutral-300' : 'border-linea'}`}>
                      <button type="button" onClick={() => ajustarStock(p.id, talle, -1)} disabled={n === 0}
                        className="grid size-7 place-items-center rounded-full hover:bg-polvo disabled:opacity-30" aria-label={`Una menos en talle ${talle}`}>
                        <IconoMenos className="size-3.5" />
                      </button>
                      <span className="px-1 text-[13px]"><span className="text-humo">{talle}</span> <strong className="font-semibold">{n}</strong></span>
                      <button type="button" onClick={() => ajustarStock(p.id, talle, 1)}
                        className="grid size-7 place-items-center rounded-full hover:bg-polvo" aria-label={`Una más en talle ${talle}`}>
                        <IconoMas className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
