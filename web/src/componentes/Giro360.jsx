// La prenda real girando: son fotos sacadas de un video corto, y al arrastrar se
// pasa de una a otra.
import { useRef, useState } from 'react'

export default function Giro360({ fotos, nombre }) {
  const [cual, setCual] = useState(0)
  const desde = useRef(null)
  const pasar = (n) => setCual(((n % fotos.length) + fotos.length) % fotos.length)
  return (
    <div role="slider" tabIndex={0} aria-label={`Girar ${nombre}`} aria-valuemin={1} aria-valuemax={fotos.length} aria-valuenow={cual + 1}
      className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
      onPointerDown={(e) => { desde.current = { x: e.clientX, cual }; e.currentTarget.setPointerCapture(e.pointerId) }}
      onPointerMove={(e) => {
        // Una vuelta entera es arrastrar casi todo el ancho de la foto.
        if (desde.current) pasar(desde.current.cual + Math.round(((e.clientX - desde.current.x) / (e.currentTarget.clientWidth * 0.8)) * fotos.length))
      }}
      onPointerUp={() => { desde.current = null }} onPointerCancel={() => { desde.current = null }}
      onKeyDown={(e) => {
        const lado = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
        if (!lado) return
        e.preventDefault()
        pasar(cual + lado)
      }}>
      {/* Todas cargadas y una visible: asi no parpadea al girar. */}
      {fotos.map((f, i) => <img key={i} src={f} alt="" draggable={false} className={`absolute inset-0 size-full object-cover ${i === cual ? '' : 'invisible'}`} />)}
    </div>
  )
}
