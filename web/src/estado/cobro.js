// Donde se guardan las ventas del cobro simple: en este navegador, aparte de los
// datos de ejemplo ("Reiniciar demo" no las toca). No se comparten entre aparatos;
// para eso, y por si se rompe el telefono, estan las copias en archivo.
import { useSyncExternalStore } from 'react'
import { cobroVacio, leerCopia } from '../servicios/cobro.js'
import { aplicar, ErrorDeRegla } from '../servicios/reglas.js'

const CLAVE = 'pikaras.cobro.v1'
const oyentes = new Set()
let texto = null
let actual = cobroVacio()

// Trae lo ultimo guardado (puede haberlo cambiado otra pestana).
function leer() {
  const guardado = localStorage.getItem(CLAVE)
  if (guardado === texto) return actual
  if (guardado === null) actual = cobroVacio()
  else {
    try {
      actual = leerCopia(guardado)
    } catch (e) {
      if (!(e instanceof ErrorDeRegla)) throw e
      // Son ventas de verdad: lo que no se entiende se aparta, no se pisa.
      localStorage.setItem(`${CLAVE}.danado.${Date.now()}`, guardado)
      localStorage.removeItem(CLAVE)
      actual = cobroVacio()
      texto = null
      return actual
    }
  }
  texto = guardado
  return actual
}

// Primero se guarda y despues se muestra: si no entro, la venta no figura.
function guardar(datos) {
  const nuevo = JSON.stringify(datos)
  localStorage.setItem(CLAVE, nuevo)
  texto = nuevo
  actual = datos
  for (const f of oyentes) f()
}

function intentar(accion) {
  try {
    return { ok: true, ...accion() }
  } catch (e) {
    if (e instanceof ErrorDeRegla) return { ok: false, error: e.message }
    if (e instanceof DOMException) return { ok: false, error: 'No se pudo guardar: este navegador no deja o se quedó sin espacio. No uses el modo incógnito.' }
    throw e
  }
}

window.addEventListener('storage', (e) => {
  if (e.key !== CLAVE && e.key !== null) return
  intentar(leer)
  for (const f of oyentes) f()
})
intentar(leer)

function suscribir(f) {
  oyentes.add(f)
  return () => oyentes.delete(f)
}

export function useCobro() {
  return useSyncExternalStore(suscribir, () => actual)
}

export function hacerCobro(regla, datos) {
  return intentar(() => {
    const [nueva, resultado] = aplicar(leer(), regla, datos)
    guardar(nueva)
    return resultado
  })
}

export function recuperarCopia(datos) {
  return intentar(() => guardar(datos))
}

// Le pide al navegador que no borre estos datos para hacer lugar.
export function pedirQueNoSeBorre() {
  navigator.storage?.persist?.().catch(() => {})
}
