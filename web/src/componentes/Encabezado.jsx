import { Link, NavLink } from 'react-router'
import { useTienda } from '../estado/tienda.jsx'
import { cantidadPrendas } from '../servicios/precios.js'
import { DESCUENTO_TRANSFERENCIA } from '../datos/negocio.js'
import { CATEGORIAS } from '../datos/negocio.js'
import { IconoBolsa } from './Iconos.jsx'

export default function Encabezado() {
  const { itemsBolsa, setBolsaAbierta } = useTienda()
  const cantidad = cantidadPrendas(itemsBolsa)

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur">
      <p className="bg-tinta px-4 py-2 text-center text-[12px] font-medium text-white">
        Envíos a todo el país y {DESCUENTO_TRANSFERENCIA * 100}% off por transferencia
      </p>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 border-b border-linea px-4 sm:px-6">
        <Link to="/" aria-label="Pikaras, ir al inicio" className="shrink-0">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Pikaras, ropa de damas" className="h-9 w-auto" />
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium md:flex" aria-label="Categorías">
          {CATEGORIAS.map((c) => (
            <NavLink key={c.id} to={`/?categoria=${c.id}#catalogo`} className="hover:text-vino">
              {c.nombre}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setBolsaAbierta(true)}
          className="relative -mr-2 flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium hover:bg-polvo"
          aria-label={`Abrir la bolsa (${cantidad} prendas)`}
        >
          <IconoBolsa className="size-6" />
          <span className="hidden sm:inline">Bolsa</span>
          {cantidad > 0 && (
            <span className="absolute top-0.5 left-7 grid size-5 place-items-center rounded-full bg-labial text-[11px] font-semibold text-white sm:static sm:size-auto sm:bg-transparent sm:text-sm sm:text-labial">
              {cantidad}
            </span>
          )}
        </button>
      </div>
    </header>
  )
}
