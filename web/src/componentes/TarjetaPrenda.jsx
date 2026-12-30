import { Link } from 'react-router'
import { useTienda } from '../estado/tienda.jsx'
import { etiquetaPromo } from '../servicios/promos.js'
import { stockTotal } from '../servicios/precios.js'
import { IconoCorazon } from './Iconos.jsx'
import Precio from './Precio.jsx'

export default function TarjetaPrenda({ prenda }) {
  const { clienta, favorito } = useTienda()
  const gusta = clienta?.favoritos.includes(prenda.id)
  const unidades = stockTotal(prenda)
  const talles = Object.entries(prenda.stock).filter(([, n]) => n > 0).map(([t]) => t)
  const agotada = unidades === 0

  return (
    <div className="relative">
    <Link to={`/prenda/${prenda.id}`} className="group block">
      <div className="relative overflow-hidden rounded-2xl bg-polvo">
        <img
          src={prenda.foto}
          alt={prenda.nombre}
          loading="lazy"
          className={`aspect-[3/4] w-full object-cover object-[50%_35%] transition-transform duration-500 group-hover:scale-[1.03] ${agotada ? 'opacity-50 grayscale' : ''}`}
        />
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5">
          {!agotada && [prenda.promo.porcentaje, prenda.promo.otra].filter(Boolean).map((p) => (
            <span key={p.id} className="rounded-full bg-tinta px-2.5 py-1 text-[11px] font-semibold text-white">{etiquetaPromo(p)}</span>
          ))}
          {prenda.nuevo && !agotada && (
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold">Nuevo</span>
          )}
          {!agotada && unidades <= 2 && (
            <span className="rounded-full bg-labial px-2.5 py-1 text-[11px] font-semibold text-white">Últimas unidades</span>
          )}
          {agotada && (
            <span className="rounded-full bg-tinta px-2.5 py-1 text-[11px] font-semibold text-white">Sin stock</span>
          )}
        </div>
        {(prenda.modelo3d || prenda.giro) && <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold">{prenda.modelo3d ? 'Se ve en 3D' : 'Se puede girar'}</span>}
      </div>
      <div className="mt-3 px-0.5">
        <p className="text-[15px] font-medium leading-snug">{prenda.nombre}</p>
        <Precio prenda={prenda} />
        {!agotada && (
          <p className="mt-1.5 text-[12px] text-humo">
            {talles.length === 1 && talles[0] === 'Único' ? 'Talle único' : `Talles ${talles.join(', ')}`}
          </p>
        )}
      </div>
    </Link>
    {clienta && (
      <button type="button" onClick={() => favorito(prenda.id)} aria-pressed={gusta} aria-label={gusta ? `Sacar ${prenda.nombre} de favoritos` : `Guardar ${prenda.nombre} en favoritos`}
        className="absolute top-2 right-2 grid size-10 place-items-center rounded-full bg-white/90 text-tinta hover:bg-white">
        <IconoCorazon lleno={gusta} className="size-5" />
      </button>
    )}
    </div>
  )
}
