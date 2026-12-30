import { useState } from 'react'
import { ubicacion } from '../../datos/locales.js'
import { abrirCaja } from '../../servicios/reglas.js'
import { useSistema } from '../sesion.jsx'
import { Campo, Monto } from '../ui.jsx'

export default function AbrirCaja() {
  const { localId, ejecutar } = useSistema()
  const [fondo, setFondo] = useState('')
  return (
    <form className="grid items-end gap-5 rounded-3xl p-5 text-white sm:p-6 md:grid-cols-[1fr_auto]" style={{ background: ubicacion(localId).fondo }}
      onSubmit={(e) => { e.preventDefault(); ejecutar(abrirCaja, { localId, fondo: fondo === '' ? NaN : fondo }, 'Caja abierta. ¡Buenas ventas!') }}>
      <div>
        <p className="text-3xl font-extrabold tracking-tight">La caja está cerrada</p>
        <p className="mt-1 text-sm text-white/85">Para vender, contá el cambio con el que arrancás y abrila.</p>
      </div>
      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <Campo etiqueta={<span className="text-white">Cambio en efectivo</span>} className="text-black md:w-44"><Monto valor={fondo} alCambiar={setFondo} placeholder="20.000" /></Campo>
        <button type="submit" className="min-h-12 rounded-full bg-white px-6 text-sm font-semibold text-black hover:bg-white/90">Abrir caja</button>
      </div>
    </form>
  )
}
