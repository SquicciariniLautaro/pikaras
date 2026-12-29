import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router'
import { TiendaProvider } from './estado/tienda.jsx'
import Encabezado from './componentes/Encabezado.jsx'
import Pie from './componentes/Pie.jsx'
import Bolsa from './componentes/Bolsa.jsx'
import Inicio from './paginas/Inicio.jsx'
import Prenda from './paginas/Prenda.jsx'
import Compra from './paginas/Compra.jsx'
import Confirmacion from './paginas/Confirmacion.jsx'
import Panel from './panel/Panel.jsx'
import Etiqueta from './panel/Etiqueta.jsx'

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
    <TiendaProvider>
      <BrowserRouter basename={CARPETA || undefined}>
        <ArribaAlNavegar />
        <Routes>
          <Route path="/" element={<Tienda><Inicio /></Tienda>} />
          <Route path="/prenda/:id" element={<Tienda><Prenda /></Tienda>} />
          <Route path="/compra" element={<Tienda><Compra /></Tienda>} />
          <Route path="/pedido/:numero" element={<Tienda><Confirmacion /></Tienda>} />
          <Route path="/panel" element={<Panel />} />
          <Route path="/panel/etiqueta/:numero" element={<Etiqueta />} />
          <Route path="*" element={<Tienda><Inicio /></Tienda>} />
        </Routes>
      </BrowserRouter>
    </TiendaProvider>
  )
}
