// Quien esta usando el sistema y desde que puerta entro. En la demo se elige a
// mano; en el sistema real sale del usuario y contrasena de cada persona.
import { createContext, useContext, useMemo } from 'react'
import { hacer, useBase } from '../estado/base.js'
import { avisar } from './avisos.js'

const Contexto = createContext(null)

export function SesionProvider({ puerta, nombre, children }) {
  const base = useBase()
  const valor = useMemo(() => {
    const quien = { puerta, nombre }
    return {
      base,
      quien,
      localId: puerta === 'central' ? null : puerta,
      // Hace la accion y muestra como salio.
      ejecutar(regla, datos, mensaje) {
        const r = hacer(regla, { quien, ...datos })
        if (!r.ok) avisar(r.error, 'error')
        else if (mensaje) avisar(typeof mensaje === 'function' ? mensaje(r) : mensaje)
        return r
      },
    }
  }, [base, puerta, nombre])
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSistema() {
  return useContext(Contexto)
}
