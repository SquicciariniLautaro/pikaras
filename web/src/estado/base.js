// La "base de datos" de la demo: un solo objeto guardado en el navegador, que
// comparten la tienda, los locales y la Casa Central. Si se abren dos pestanas,
// lo que pasa en una aparece en la otra al instante. Entre telefonos distintos NO
// se comparte: para eso hace falta el sistema real.
import { useSyncExternalStore } from 'react'
import { crearSemilla } from '../datos/semilla.js'
import { aplicar, ErrorDeRegla } from '../servicios/reglas.js'

const CLAVE = 'pikaras.sistema.v3'
const oyentes = new Set()
let texto = null
let actual = null

function guardar(base) {
  actual = base
  texto = JSON.stringify(base)
  localStorage.setItem(CLAVE, texto)
}

// Lee lo ultimo guardado (puede haberlo cambiado otra pestana).
function leer() {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (guardado && guardado === texto) return actual
    if (guardado) {
      actual = JSON.parse(guardado)
      texto = guardado
      return actual
    }
  } catch {
    // Datos rotos o navegador sin almacenamiento: se arranca de nuevo.
    if (actual) return actual
  }
  actual = crearSemilla()
  try {
    localStorage.removeItem('pikaras.sistema.v2') // la demo anterior ocupa lugar
    guardar(actual)
  } catch {
    // Modo privado sin almacenamiento: la demo anda hasta que se cierre.
  }
  return actual
}

function avisar() {
  for (const f of oyentes) f()
}

function suscribir(f) {
  oyentes.add(f)
  return () => oyentes.delete(f)
}

window.addEventListener('storage', (e) => {
  if (e.key !== CLAVE) return
  leer()
  avisar()
})
leer()

export function useBase() {
  return useSyncExternalStore(suscribir, () => actual)
}

// Corre una regla sobre lo ultimo guardado. Devuelve { ok, ...resultado } o
// { ok: false, error } con un mensaje para mostrar.
export function hacer(regla, datos) {
  try {
    const [nueva, resultado] = aplicar(leer(), regla, datos)
    guardar(nueva)
    avisar()
    return { ok: true, ...resultado }
  } catch (e) {
    if (e instanceof ErrorDeRegla) return { ok: false, error: e.message }
    if (e?.name === 'QuotaExceededError') return { ok: false, error: 'La demo se quedó sin espacio en este navegador. Tocá "Reiniciar demo".' }
    throw e
  }
}

export function baseActual() {
  return leer()
}

export function reiniciarDemo() {
  guardar(crearSemilla())
  avisar()
}
