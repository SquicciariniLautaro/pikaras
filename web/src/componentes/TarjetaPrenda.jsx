import { Link } from 'react-router'
import { pesos, precioTransferencia, stockTotal } from '../servicios/precios.js'
import { DESCUENTO_TRANSFERENCIA } from '../datos/negocio.js'

export default function TarjetaPrenda({ prenda }) {
  const unidades = stockTotal(prenda)
  const talles = Object.entries(prenda.stock).filter(([, n]) => n > 0).map(([t]) => t)
  const agotada = unidades === 0

  return (
    <Link to={`/prenda/${prenda.id}`} className="group block">
      <div className="relative overflow-hidden rounded-2xl bg-polvo">
        <img
          src={prenda.foto}
          alt={prenda.nombre}
          loading="lazy"
          className={`aspect-[3/4] w-full object-cover object-[50%_35%] transition-transform duration-500 group-hover:scale-[1.03] ${agotada ? 'opacity-50 grayscale' : ''}`}
        />
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5">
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
      </div>
      <div className="mt-3 px-0.5">
        <p className="text-[15px] font-medium leading-snug">{prenda.nombre}</p>
        <p className="mt-0.5 text-[15px] font-semibold">{pesos(prenda.precio)}</p>
        <p className="text-[12px] text-vino">
          {pesos(precioTransferencia(prenda.precio, DESCUENTO_TRANSFERENCIA))} con transferencia
        </p>
        {!agotada && (
          <p className="mt-1.5 text-[12px] text-humo">
            {talles.length === 1 && talles[0] === 'Único' ? 'Talle único' : `Talles ${talles.join(', ')}`}
          </p>
        )}
      </div>
    </Link>
  )
}
