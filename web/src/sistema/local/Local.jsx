// La puerta de un local. Lo primero es la caja: sin caja abierta no se vende.
import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { LOCALES } from '../../datos/locales.js'
import { useBase } from '../../estado/base.js'
import { cajaAbierta } from '../../servicios/reglas.js'
import Marco from '../Marco.jsx'
import { pendientesDelLocal } from '../pendientes.js'
import { SesionProvider } from '../sesion.jsx'
import Avisos from './Avisos.jsx'
import CajaLocal from './CajaLocal.jsx'
import StockLocal from './StockLocal.jsx'
import Vender from './Vender.jsx'
import Ventas from './Ventas.jsx'

const PANTALLAS = { caja: CajaLocal, vender: Vender, avisos: Avisos, ventas: Ventas, stock: StockLocal }

export default function Local() {
  const { localId, seccion = 'caja' } = useParams()
  const local = LOCALES.find((l) => l.id === localId)
  if (!local || !PANTALLAS[seccion]) return <Navigate to="/sistema" replace />
  // Con key: al cambiar de local no queda nada del anterior en pantalla.
  return <Adentro key={localId} local={local} seccion={seccion} />
}

function Adentro({ local, seccion }) {
  const base = useBase()
  const [persona, setPersona] = useState(local.equipo[0])
  const Pantalla = PANTALLAS[seccion]
  return (
    <SesionProvider puerta={local.id} nombre={persona}>
      <Marco puerta={local.id} nombre={local.nombre} fondo={local.fondo} personas={local.equipo} persona={persona} alCambiarPersona={setPersona}
        secciones={[
          { id: 'caja', nombre: 'Caja', nota: cajaAbierta(base, local.id) ? 'Abierta' : 'Cerrada' },
          { id: 'vender', nombre: 'Vender' },
          { id: 'avisos', nombre: 'Entre locales', pendientes: pendientesDelLocal(base, local.id).total },
          { id: 'ventas', nombre: 'Ventas y cambios' },
          { id: 'stock', nombre: 'Stock' },
        ]}>
        <Pantalla />
      </Marco>
    </SesionProvider>
  )
}
