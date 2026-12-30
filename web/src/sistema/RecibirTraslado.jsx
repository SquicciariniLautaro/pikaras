// Contar lo que llego de un traslado. Lo usan los locales y la Casa Central.
import { useState } from 'react'
import { buscarPrenda, recibirTraslado } from '../servicios/reglas.js'
import { useSistema } from './sesion.jsx'
import { Lugar } from './ui.jsx'

export default function RecibirTraslado({ traslado: t }) {
  const { base, ejecutar } = useSistema()
  const [recibidas, setRecibidas] = useState(t.items.map((i) => i.cantidad))
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault()
      ejecutar(recibirTraslado, { numero: t.numero, recibidas: recibidas.map(Number) }, (r) => (r.faltan ? `Recibido. Quedó anotado que falta${r.faltan > 1 ? 'n' : ''} ${r.faltan}.` : 'Recibido completo.'))
    }}>
      <p className="text-sm font-semibold">{t.numero}, de <Lugar id={t.desde} /></p>
      {t.items.map((i, n) => (
        <label key={i.prendaId + i.talle} className="flex items-center justify-between gap-3 text-sm">
          <span>{buscarPrenda(base, i.prendaId).nombre}, talle {i.talle}<br /><span className="text-humo">Mandaron {i.cantidad}</span></span>
          <input className="campo w-20 text-center" type="number" min="0" max={i.cantidad} value={recibidas[n]} aria-label="Cuántas llegaron"
            onChange={(e) => setRecibidas(recibidas.map((r, k) => (k === n ? e.target.value : r)))} />
        </label>
      ))}
      <button type="submit" className="boton w-full">Confirmar lo que llegó</button>
    </form>
  )
}
