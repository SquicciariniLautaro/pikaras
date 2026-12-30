// Entrar, crear cuenta y recuperar la contrasena.
import { useState } from 'react'
import { useTienda } from '../estado/tienda.jsx'
import { errorDeClave } from '../servicios/claves.js'
import Clave from './Clave.jsx'

const TITULOS = { entrar: 'Entrá a tu cuenta', crear: 'Creá tu cuenta', olvide: 'Recuperá tu contraseña', nueva: 'Elegí una contraseña nueva' }

export default function Acceso({ titulo }) {
  const { entrar, registrar, recuperarClave } = useTienda()
  const [modo, setModo] = useState('entrar')
  const [d, setD] = useState({ nombre: '', email: '', telefono: '', clave: '', repetida: '' })
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const poner = (campo) => (e) => setD({ ...d, [campo]: e?.target ? e.target.value : e })

  function ir(otro) {
    setModo(otro)
    setError('')
    setD({ ...d, clave: '', repetida: '' })
  }

  async function enviar(e) {
    e.preventDefault()
    if (ocupado) return
    if (modo === 'olvide') {
      if (!/^\S+@\S+\.\S+$/.test(d.email.trim())) return setError('Revisá el correo.')
      return ir('enviado')
    }
    if (modo !== 'entrar') {
      const mala = errorDeClave(d.clave) ?? (d.clave !== d.repetida ? 'Las dos contraseñas no son iguales.' : null)
      if (mala) return setError(mala)
    }
    setOcupado(true)
    const r = modo === 'entrar' ? await entrar(d.email, d.clave)
      : modo === 'crear' ? await registrar({ nombre: d.nombre, email: d.email, telefono: d.telefono, clave: d.clave })
        : await recuperarClave(d.email, d.clave)
    setOcupado(false)
    if (!r.ok) setError(r.error)
  }

  if (modo === 'enviado') {
    return (
      <div className="rounded-3xl bg-white p-6 sm:p-8">
        <h2 className="text-2xl font-extrabold tracking-tight">Revisá tu correo</h2>
        <p className="mt-3 text-sm text-humo">Si {d.email} tiene una cuenta, le llega un link para elegir otra contraseña. Vence en una hora.</p>
        <p className="mt-5 rounded-xl bg-polvo p-4 text-sm">Como esto es un boceto, el correo no sale de verdad. <button type="button" className="font-semibold underline underline-offset-4" onClick={() => ir('nueva')}>Hacer de cuenta que abrí el link</button></p>
        <button type="button" className="mt-5 text-sm underline underline-offset-4" onClick={() => ir('entrar')}>Volver</button>
      </div>
    )
  }

  const pideNueva = modo === 'crear' || modo === 'nueva'
  return (
    <form onSubmit={enviar} noValidate className="space-y-4 rounded-3xl bg-white p-6 sm:p-8">
      <h2 className="text-2xl font-extrabold tracking-tight">{(modo === 'entrar' && titulo) || TITULOS[modo]}</h2>
      {modo === 'crear' && (
        <>
          <label className="block"><span className="etiqueta-campo">Nombre y apellido</span><input className="campo" autoComplete="name" value={d.nombre} onChange={poner('nombre')} /></label>
          <label className="block"><span className="etiqueta-campo">WhatsApp</span><input className="campo" type="tel" autoComplete="tel" placeholder="388 15 412 3456" value={d.telefono} onChange={poner('telefono')} /></label>
        </>
      )}
      {modo !== 'nueva' && <label className="block"><span className="etiqueta-campo">Correo</span><input className="campo" type="email" autoComplete="email" autoCapitalize="none" value={d.email} onChange={poner('email')} /></label>}
      {modo !== 'olvide' && <Clave key={modo} valor={d.clave} alCambiar={poner('clave')} nueva={pideNueva} etiqueta={modo === 'nueva' ? 'Contraseña nueva' : 'Contraseña'} ayuda={pideNueva ? 'Al menos 8 caracteres, con una letra y un número. Es un boceto: no uses una que tengas en otro lado.' : null} />}
      {pideNueva && <Clave valor={d.repetida} alCambiar={poner('repetida')} nueva etiqueta="Repetí la contraseña" />}
      <p className="min-h-5 text-sm font-medium text-[#b3001b]" role="alert">{error}</p>
      <button type="submit" className="boton w-full py-4" disabled={ocupado}>{{ entrar: 'Entrar', crear: 'Crear cuenta', olvide: 'Mandarme el link', nueva: 'Guardar y entrar' }[modo]}</button>
      {modo === 'entrar' ? (
        <div className="flex flex-wrap justify-between gap-3 text-sm">
          <button type="button" className="font-semibold underline underline-offset-4" onClick={() => ir('crear')}>Crear una cuenta</button>
          <button type="button" className="text-humo underline underline-offset-4" onClick={() => ir('olvide')}>Olvidé mi contraseña</button>
        </div>
      ) : <button type="button" className="text-sm underline underline-offset-4" onClick={() => ir('entrar')}>Ya tengo cuenta</button>}
      {modo === 'entrar' && (
        <p className="border-t border-linea pt-4 text-[13px] text-humo">
          Para probar sin registrarte: <button type="button" className="font-semibold text-tinta underline underline-offset-4" onClick={() => setD({ ...d, email: 'demo@pikaras.com', clave: 'pikaras2027' })}>usar la cuenta de ejemplo</button>
        </p>
      )}
    </form>
  )
}
