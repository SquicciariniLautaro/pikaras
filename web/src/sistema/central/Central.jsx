// La Casa Central: ve y configura todo, pero no vende ni cobra.
import { useEffect, useRef } from 'react'
import { Navigate, useParams } from 'react-router'
import { useBase } from '../../estado/base.js'
import { avisar } from '../avisos.js'
import Marco from '../Marco.jsx'
import { pendientesDeLaCentral } from '../pendientes.js'
import { SesionProvider } from '../sesion.jsx'
import Cajas from './Cajas.jsx'
import Clientas from './Clientas.jsx'
import Finanzas from './Finanzas.jsx'
import Pedidos from './Pedidos.jsx'
import Promos from './Promos.jsx'
import Resumen from './Resumen.jsx'
import Stock from './Stock.jsx'
import TiendaOnline from './TiendaOnline.jsx'
import Traslados from './Traslados.jsx'

const PANTALLAS = { resumen: Resumen, cajas: Cajas, pedidos: Pedidos, stock: Stock, traslados: Traslados, finanzas: Finanzas, clientas: Clientas, promos: Promos, tienda: TiendaOnline }

export default function Central() {
  const { seccion = 'resumen' } = useParams()
  const base = useBase()
  const pendientes = pendientesDeLaCentral(base)

  // Avisa cuando entra un pedido online mientras la pantalla esta abierta.
  const ultimo = base.pedidos[0]
  const conocido = useRef(ultimo?.numero)
  useEffect(() => {
    if (!ultimo || ultimo.numero === conocido.current) return
    conocido.current = ultimo.numero
    if (!ultimo.visto) avisar(`Entró el pedido ${ultimo.numero} de ${ultimo.cliente.nombre}.`)
  }, [ultimo])

  const Pantalla = PANTALLAS[seccion]
  if (!Pantalla) return <Navigate to="/sistema/central" replace />
  return (
    <SesionProvider puerta="central" nombre="Facu">
      <Marco puerta="central" nombre="Casa Central" fondo="#000000"
        secciones={[
          { id: 'resumen', nombre: 'Resumen' },
          { id: 'cajas', nombre: 'Cajas' },
          { id: 'pedidos', nombre: 'Pedidos online', pendientes: pendientes.online },
          { id: 'stock', nombre: 'Stock', pendientes: base.alertas.length },
          { id: 'traslados', nombre: 'Traslados', pendientes: pendientes.traslados },
          { id: 'finanzas', nombre: 'Finanzas' },
          { id: 'clientas', nombre: 'Clientas' },
          { id: 'promos', nombre: 'Promos' },
          { id: 'tienda', nombre: 'Tienda online' },
        ]}>
        <Pantalla />
      </Marco>
    </SesionProvider>
  )
}
