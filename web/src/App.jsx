import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { TiendaProvider } from './estado/tienda.jsx'
import Encabezado from './componentes/Encabezado.jsx'
import Pie from './componentes/Pie.jsx'
import Bolsa from './componentes/Bolsa.jsx'
import Inicio from './paginas/Inicio.jsx'
import Prenda from './paginas/Prenda.jsx'
import Compra from './paginas/Compra.jsx'
import Confirmacion from './paginas/Confirmacion.jsx'
import Cuenta from './paginas/Cuenta.jsx'
import Arrepentimiento from './paginas/Arrepentimiento.jsx'
import { LOCALES } from './datos/locales.js'

// El sistema (Casa Central y locales) se baja aparte: quien entra a comprar no
// carga nada de eso.
const Entrada = lazy(() => import('./sistema/Entrada.jsx'))
const Central = lazy(() => import('./sistema/central/Central.jsx'))
const Local = lazy(() => import('./sistema/local/Local.jsx'))
const Etiqueta = lazy(() => import('./sistema/Etiqueta.jsx'))
const Ticket = lazy(() => import('./sistema/Ticket.jsx'))

// Al cambiar de pagina se vuelve arriba (salvo los filtros del catalogo).
function ArribaAlNavegar() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Tienda({ children }) {
  return (
    <div className="fondo-tienda min-h-screen">
      <Encabezado />
      <main>{children}</main>
      <Pie />
      <Bolsa />
    </div>
  )
}

// En GitHub Pages el sitio vive en /pikaras/: el router tiene que saberlo.
const CARPETA = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={CARPETA || undefined}>
      <TiendaProvider>
        <ArribaAlNavegar />
        <Suspense fallback={<p className="p-10 text-center text-sm text-humo">Cargando…</p>}>
          <Routes>
            <Route path="/" element={<Tienda><Inicio /></Tienda>} />
            {LOCALES.map((l) => <Route key={l.id} path={`/catalogo/${l.id}`} element={<Tienda><Inicio key={l.id} /></Tienda>} />)}
            <Route path="/prenda/:id" element={<Tienda><Prenda /></Tienda>} />
            <Route path="/compra" element={<Tienda><Compra /></Tienda>} />
            <Route path="/pedido/:numero" element={<Tienda><Confirmacion /></Tienda>} />
            <Route path="/cuenta" element={<Tienda><Cuenta /></Tienda>} />
            <Route path="/arrepentimiento" element={<Tienda><Arrepentimiento /></Tienda>} />
            <Route path="/sistema" element={<Entrada />} />
            <Route path="/sistema/central/:seccion?" element={<Central />} />
            <Route path="/sistema/local/:localId/:seccion?" element={<Local />} />
            <Route path="/sistema/etiqueta/:numero" element={<Etiqueta />} />
            <Route path="/sistema/ticket/:numero" element={<Ticket />} />
            <Route path="/panel" element={<Navigate to="/sistema" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </TiendaProvider>
    </BrowserRouter>
  )
}
