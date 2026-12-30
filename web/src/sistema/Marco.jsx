// Encabezado y pestanas que comparten la Casa Central y los locales. Cada puerta
// tiene su color, para saber de un vistazo donde se esta parado.
import { Link, NavLink, useNavigate } from 'react-router'
import { LOCALES } from '../datos/locales.js'
import { reiniciarDemo } from '../estado/base.js'
import { avisar } from './avisos.js'
import { Aviso } from './ui.jsx'

export default function Marco({ puerta, nombre, fondo, personas, persona, alCambiarPersona, secciones, children }) {
  const navegar = useNavigate()
  const raiz = puerta === 'central' ? '/sistema/central' : `/sistema/local/${puerta}`

  function reiniciar() {
    if (!confirm('¿Volver la demo a como estaba al principio? Se borra todo lo que probaste.')) return
    reiniciarDemo()
    avisar('La demo volvió a empezar.')
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="no-imprimir text-white" style={{ background: fondo }}>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-2 gap-y-2 px-4 pt-3 pb-2 max-sm:flex-nowrap sm:gap-x-5 sm:px-6">
          <Link to="/sistema" aria-label="Volver a elegir por dónde entrar" className="shrink-0">
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Pikaras" className="h-8 w-auto invert" />
          </Link>
          <p className="hidden min-w-0 flex-1 truncate text-lg font-semibold sm:block">{nombre}</p>
          {personas && (
            <label className="flex min-w-0 items-center gap-2 text-[13px] max-sm:flex-1">
              <span className="whitespace-nowrap text-white/75 max-sm:sr-only">Atiende</span>
              <select value={persona} onChange={(e) => alCambiarPersona(e.target.value)} className="h-10 w-full min-w-0 rounded-full border border-white/30 bg-transparent px-3 font-medium [&>option]:text-black">
                {personas.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
          )}
          <label className="flex min-w-0 items-center gap-2 text-[13px] max-sm:flex-1">
            <span className="whitespace-nowrap text-white/75 max-sm:sr-only">Ver como</span>
            <select value={puerta} onChange={(e) => navegar(e.target.value === 'central' ? '/sistema/central' : `/sistema/local/${e.target.value}`)}
              className="h-10 w-full min-w-0 rounded-full border border-white/30 bg-transparent px-3 font-medium [&>option]:text-black">
              <option value="central">Casa Central</option>
              {LOCALES.map((l) => <option key={l.id} value={l.id}>{l.corto}</option>)}
            </select>
          </label>
        </div>
        <nav className="mx-auto flex max-w-7xl flex-wrap gap-x-1 px-2 sm:px-4" aria-label="Secciones">
          {secciones.map((s) => (
            <NavLink key={s.id} to={s.id === secciones[0].id ? raiz : `${raiz}/${s.id}`} end
              className={({ isActive }) => `flex items-center gap-1.5 rounded-t-xl px-3 py-2.5 text-[13px] font-medium sm:text-sm ${isActive ? 'bg-neutral-50 text-black' : 'text-white/85 hover:text-white'}`}>
              {s.nombre}
              {s.nota && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.nota === 'Abierta' ? 'bg-emerald-200 text-emerald-950' : 'bg-amber-200 text-amber-950'}`}>{s.nota}</span>}
              {s.pendientes > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1.5 text-[11px] font-bold text-black ring-1 ring-black/15">{s.pendientes}</span>}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>

      <footer className="no-imprimir mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-24 text-[12px] text-humo sm:px-6">
        <p className="max-w-xl">Boceto de demostración. Los datos son de ejemplo y se guardan solo en este navegador.</p>
        <p className="flex gap-4">
          <Link to="/" className="underline underline-offset-4">Ver la tienda</Link>
          <button type="button" onClick={reiniciar} className="underline underline-offset-4">Reiniciar demo</button>
        </p>
      </footer>
      <Aviso />
    </div>
  )
}
