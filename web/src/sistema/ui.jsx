// Piezas que se repiten en las pantallas del sistema.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { ubicacion } from '../datos/locales.js'
import { urlFoto } from '../componentes/foto.js'
import { IconoAviso, IconoCerrar, IconoCheck } from '../componentes/Iconos.jsx'
import { avisos, cerrarAviso } from './avisos.js'

export function Aviso() {
  const aviso = useSyncExternalStore(avisos.suscribir, avisos.leer)
  return (
    <div className="no-imprimir pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4" aria-live="assertive">
      {aviso && (
        <button key={aviso.id} type="button" onClick={cerrarAviso}
          className={`pointer-events-auto flex max-w-md animate-entrar items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium text-white shadow-xl ${aviso.tipo === 'error' ? 'bg-labial' : 'bg-tinta'}`}>
          {aviso.tipo === 'error' ? <IconoAviso className="size-5 shrink-0" /> : <IconoCheck className="size-5 shrink-0" />}
          {aviso.texto}
        </button>
      )}
    </div>
  )
}

export function Modal({ titulo, alCerrar, children, ancho = 'max-w-lg' }) {
  const caja = useRef(null)
  const cerrar = useRef(alCerrar)
  useEffect(() => { cerrar.current = alCerrar })
  useEffect(() => {
    const antes = document.activeElement
    const conTecla = (e) => {
      if (e.key === 'Escape') cerrar.current()
      if (e.key !== 'Tab') return
      // El foco no se escapa de la ventana.
      const lista = [...caja.current.querySelectorAll('button, input, select, textarea, a[href]')].filter((x) => !x.disabled)
      const borde = e.shiftKey ? lista[0] : lista.at(-1)
      if (document.activeElement === borde || !caja.current.contains(document.activeElement)) {
        e.preventDefault()
        ;(e.shiftKey ? lista.at(-1) : lista[0])?.focus()
      }
    }
    document.addEventListener('keydown', conTecla)
    document.body.style.overflow = 'hidden'
    if (!caja.current.contains(antes)) caja.current.focus()
    return () => {
      document.removeEventListener('keydown', conTecla)
      document.body.style.overflow = ''
      antes?.focus?.()
    }
  }, [])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button type="button" tabIndex={-1} aria-label="Cerrar" onClick={alCerrar} className="absolute inset-0 animate-entrar bg-black/50" />
      <section ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-label={titulo}
        className={`relative flex max-h-[92dvh] w-full ${ancho} animate-entrar flex-col rounded-t-3xl bg-white outline-none sm:rounded-3xl`}>
        <header className="flex items-center justify-between gap-4 border-b border-linea px-5 py-4">
          <h2 className="text-lg leading-tight font-semibold">{titulo}</h2>
          <button type="button" onClick={alCerrar} className="-mr-2 rounded-full p-2 hover:bg-polvo" aria-label="Cerrar"><IconoCerrar /></button>
        </header>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
      </section>
    </div>
  )
}

export function Titulo({ children, detalle, derecha }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{children}</h1>
        {detalle && <p className="mt-1 max-w-2xl text-sm text-humo">{detalle}</p>}
      </div>
      {derecha}
    </div>
  )
}

export function Caja({ titulo, detalle, derecha, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-linea bg-white p-4 sm:p-5 ${className}`}>
      {titulo && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-semibold">{titulo}</h2>
            {detalle && <p className="mt-0.5 text-[13px] text-humo">{detalle}</p>}
          </div>
          {derecha}
        </div>
      )}
      {children}
    </section>
  )
}

export function Vacio({ children }) {
  return <p className="rounded-2xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-humo">{children}</p>
}

// Puntito de color + nombre: asi se nombra a cada lugar en todo el sistema.
export function Lugar({ id, className = '' }) {
  const u = ubicacion(id)
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className}`}>
      <span className="size-2.5 shrink-0 rounded-full" style={{ background: u.color }} aria-hidden="true" />
      {u.corto}
    </span>
  )
}

export function MiniPrenda({ prenda, children, className = 'h-16 w-12' }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <img src={urlFoto(prenda.foto)} alt="" className={`${className} shrink-0 rounded-lg object-cover object-[50%_35%]`} />
      <div className="min-w-0 text-sm">
        <p className="font-semibold break-words">{prenda.nombre}</p>
        <div className="text-[13px] text-humo">{children}</div>
      </div>
    </div>
  )
}

export function Campo({ etiqueta, children, ayuda, className = '' }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="etiqueta-campo">{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-1.5 block text-[12px] text-humo">{ayuda}</span>}
    </label>
  )
}

// Campo de pesos: muestra los puntos de miles y devuelve el numero ('' si esta vacio).
export function Monto({ valor, alCambiar, className = '', ...resto }) {
  return (
    <span className="relative block min-w-0">
      <span className="absolute top-1/2 left-4 -translate-y-1/2 text-humo" aria-hidden="true">$</span>
      <input className={`campo pl-8 ${className}`} inputMode="numeric" value={valor === '' ? '' : Number(valor).toLocaleString('es-AR')}
        onChange={(e) => { const n = e.target.value.replace(/\D/g, ''); alCambiar(n === '' ? '' : Number(n)) }} {...resto} />
    </span>
  )
}

export function Opciones({ valor, alCambiar, opciones, etiqueta }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={etiqueta}>
      {opciones.map((o) => (
        <button key={o.id} type="button" onClick={() => alCambiar(o.id)} aria-pressed={valor === o.id} disabled={o.apagada}
          className={`min-h-10 rounded-full border px-4 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${valor === o.id ? 'border-tinta bg-tinta text-white' : 'border-linea bg-white hover:border-tinta'}`}>
          {o.nombre}
        </button>
      ))}
    </div>
  )
}
