// Por donde entra cada uno. En la demo no pide usuario ni contrasena.
import { Link } from 'react-router'
import { LOCALES } from '../datos/locales.js'
import { useBase } from '../estado/base.js'
import { cajaAbierta } from '../servicios/reglas.js'
import { pendientesDelLocal, pendientesDeLaCentral } from './pendientes.js'

export default function Entrada() {
  const base = useBase()
  const central = pendientesDeLaCentral(base)
  return (
    <div className="min-h-screen bg-tinta text-white">
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Pikaras" className="h-12 w-auto invert" />
        <h1 className="mt-8 text-4xl leading-none font-extrabold tracking-tight sm:text-6xl">¿Por dónde entrás?</h1>
        <p className="mt-4 max-w-xl text-white/70">
          Un solo sistema, varias puertas. Lo que pasa en un local lo ven al instante la Casa Central y los demás.
        </p>

        <Link to="/sistema/central" className="mt-10 flex flex-wrap items-end justify-between gap-4 rounded-3xl bg-white p-6 text-black transition-transform hover:-translate-y-0.5 sm:p-8">
          <span>
            <span className="block text-3xl font-extrabold tracking-tight">Casa Central</span>
            <span className="mt-2 block max-w-lg text-sm text-humo">Stock de todos los lugares, pedidos online, finanzas, clientas, promos y configuración. No vende ni cobra.</span>
          </span>
          <span className="text-sm font-semibold">{central.online ? `${central.online} pedidos online para ver` : 'Todo al día'}</span>
        </Link>

        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {LOCALES.map((l) => {
            const avisos = pendientesDelLocal(base, l.id).total
            return (
              <li key={l.id}>
                <Link to={`/sistema/local/${l.id}`} className="flex h-full min-h-44 flex-col justify-between rounded-3xl p-6 transition-transform hover:-translate-y-0.5" style={{ background: l.fondo }}>
                  <span>
                    <span className="block text-2xl leading-tight font-extrabold tracking-tight">{l.nombre}</span>
                    <span className="mt-1 block text-sm text-white/80">{l.lugar}</span>
                  </span>
                  <span className="mt-6 text-sm font-medium">
                    Caja {cajaAbierta(base, l.id) ? 'abierta' : 'cerrada'}{avisos ? `, ${avisos} ${avisos === 1 ? 'aviso' : 'avisos'}` : ''}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
        <Link to="/" className="mt-10 inline-block text-sm text-white/80 underline underline-offset-4 hover:text-white">Ir a la tienda online</Link>
      </main>
    </div>
  )
}
