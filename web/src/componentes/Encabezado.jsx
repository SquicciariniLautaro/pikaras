import { Link, NavLink } from 'react-router'
import { useTienda } from '../estado/tienda.jsx'
import { cantidadPrendas } from '../servicios/precios.js'
import { LOCALES } from '../datos/locales.js'
import { CATEGORIAS } from '../datos/negocio.js'
import { IconoBolsa, IconoPersona } from './Iconos.jsx'

export default function Encabezado() {
  const { itemsBolsa, setBolsaAbierta, inicio, local, clienta, ajustes } = useTienda()
  const cantidad = cantidadPrendas(itemsBolsa)

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur">
      <p className="bg-tinta px-4 py-2 text-center text-[12px] font-medium text-white">
        {ajustes.aviso}
      </p>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 border-b border-linea px-4 sm:px-6">
        <Link to={inicio} aria-label="Pikaras, ir al inicio" className="flex shrink-0 items-center gap-3">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Pikaras, ropa de damas" className="h-9 w-auto" />
          {local && <span className="rounded-full px-3 py-1 text-[12px] font-semibold text-white" style={{ background: local.fondo }}>{local.corto}</span>}
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium md:flex" aria-label="Categorías">
          {CATEGORIAS.map((c) => (
            <NavLink key={c.id} to={`${inicio}?categoria=${c.id}#catalogo`} className="hover:text-vino">
              {c.nombre}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center">
        <Link to="/cuenta" className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium hover:bg-polvo" aria-label={clienta ? 'Mi cuenta' : 'Entrar o crear cuenta'}>
          <IconoPersona className="size-6" />
          <span className="hidden max-w-32 truncate sm:inline">{clienta ? clienta.nombre.split(' ')[0] : 'Entrar'}</span>
        </Link>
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
      </div>
      <nav className="border-b border-linea" aria-label="Catálogo de cada local">
        <ul className="mx-auto flex max-w-6xl flex-wrap gap-x-5 px-4 text-[12px] sm:px-6">
          {[{ id: 'online', corto: 'Toda la tienda', ruta: '/' }, ...LOCALES.map((l) => ({ ...l, ruta: `/catalogo/${l.id}` }))].map((l) => {
            const activo = l.id === (local?.id ?? 'online')
            return <li key={l.id}><Link to={l.ruta} aria-current={activo ? 'page' : undefined} className={`block py-2 ${activo ? 'font-semibold underline decoration-2 underline-offset-[6px]' : 'text-humo hover:text-tinta'}`}>{l.corto}</Link></li>
          })}
        </ul>
      </nav>
    </header>
  )
}
