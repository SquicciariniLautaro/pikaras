// Boton de arrepentimiento: tiene que estar a la vista y no puede pedir cuenta.
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { hacer } from '../estado/base.js'
import { pedirArrepentimiento } from '../servicios/reglas.js'

export default function Arrepentimiento() {
  const [parametros] = useSearchParams()
  const [d, setD] = useState({ numero: parametros.get('pedido') ?? '', telefono: '', motivo: '' })
  const [r, setR] = useState(null)
  const poner = (campo) => (e) => setD({ ...d, [campo]: e.target.value })

  return (
    <div className="mx-auto max-w-xl px-4 pt-8 sm:px-6 md:pt-14">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">¿Te arrepentiste?</h1>
      <p className="mt-4">Tenés 10 días corridos desde que recibís la compra para devolverla, sin dar explicaciones. La devolución la pagamos nosotros.</p>
      {r?.ok ? (
        <div className="mt-8 rounded-3xl bg-white p-6 sm:p-8" role="status">
          <p className="text-2xl font-extrabold tracking-tight">Lo recibimos</p>
          <p className="mt-2 text-sm">Tu código es <strong>{r.codigo}</strong>. Te escribimos por WhatsApp dentro de las 24 horas para coordinar.</p>
        </div>
      ) : (
        <form className="mt-8 space-y-4 rounded-3xl bg-white p-6 sm:p-8" onSubmit={(e) => { e.preventDefault(); setR(hacer(pedirArrepentimiento, d)) }}>
          <label className="block"><span className="etiqueta-campo">Número de pedido</span><input className="campo" placeholder="PK-1041" value={d.numero} onChange={poner('numero')} /></label>
          <label className="block"><span className="etiqueta-campo">WhatsApp con el que compraste</span><input className="campo" type="tel" value={d.telefono} onChange={poner('telefono')} /></label>
          <label className="block"><span className="etiqueta-campo">¿Nos querés contar por qué? (opcional)</span><textarea className="campo" rows="3" value={d.motivo} onChange={poner('motivo')} /></label>
          <p className="min-h-5 text-sm font-medium text-[#b3001b]" role="alert">{r?.error}</p>
          <button type="submit" className="boton w-full">Quiero devolver mi compra</button>
        </form>
      )}
    </div>
  )
}
