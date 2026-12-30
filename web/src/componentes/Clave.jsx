// Campo de contrasena con el ojito para verla.
import { useId, useState } from 'react'
import { IconoOjo, IconoOjoTachado } from './Iconos.jsx'

export default function Clave({ etiqueta = 'Contraseña', valor, alCambiar, nueva = false, ayuda }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return (
    <div>
      <label htmlFor={id} className="etiqueta-campo">{etiqueta}</label>
      <div className="relative">
        <input id={id} className="campo pr-14" type={visible ? 'text' : 'password'} value={valor} onChange={(e) => alCambiar(e.target.value)}
          autoComplete={nueva ? 'new-password' : 'current-password'} autoCapitalize="none" spellCheck="false" />
        <button type="button" onClick={() => setVisible(!visible)} aria-pressed={visible} aria-label={visible ? 'Ocultar la contraseña' : 'Ver la contraseña'}
          className="absolute top-1/2 right-1.5 grid size-10 -translate-y-1/2 place-items-center rounded-full text-black/60 hover:text-black">
          {visible ? <IconoOjoTachado className="size-[22px]" /> : <IconoOjo className="size-[22px]" />}
        </button>
      </div>
      {ayuda && <p className="mt-1.5 text-[12px] text-humo">{ayuda}</p>}
    </div>
  )
}
