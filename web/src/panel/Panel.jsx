import { useState } from 'react'
import { Link } from 'react-router'
import { useTienda } from '../estado/tienda.jsx'
import Pedidos from './Pedidos.jsx'
import Stock from './Stock.jsx'

// Panel del local. En la demo no pide usuario; en el sistema real entra solo
// la gente de Pikaras con su correo.
export default function Panel() {
  const [pestana, setPestana] = useState('pedidos')
  const { pedidos, reiniciarDemo } = useTienda()
  const aPreparar = pedidos.filter((p) => p.estado === 'pagado').length

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-linea bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Pikaras" className="h-8 w-auto" />
            <span className="rounded-full bg-tinta px-2.5 py-0.5 text-[12px] font-medium text-white">Panel</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <button type="button" onClick={() => { if (confirm('¿Volver la demo a como estaba al principio?')) reiniciarDemo() }}
              className="text-humo hover:text-tinta">Reiniciar demo</button>
            <Link to="/" className="font-medium underline underline-offset-4">Ver la tienda</Link>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-6 px-4 sm:px-6" aria-label="Secciones del panel">
          {[
            ['pedidos', `Pedidos${aPreparar ? ` (${aPreparar} a preparar)` : ''}`],
            ['stock', 'Prendas y stock'],
          ].map(([id, nombre]) => (
            <button key={id} type="button" onClick={() => setPestana(id)} aria-current={pestana === id}
              className={`border-b-2 pt-2 pb-3 text-sm font-medium ${pestana === id ? 'border-tinta' : 'border-transparent text-humo hover:text-tinta'}`}>
              {nombre}
            </button>
          ))}
        </nav>
      </header>

      <p className="mx-auto max-w-6xl px-4 pt-4 text-[12px] text-humo sm:px-6">
        Esto es una demo: los pedidos y el stock se guardan solo en este navegador.
      </p>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {pestana === 'pedidos' ? <Pedidos /> : <Stock />}
      </main>
    </div>
  )
}
