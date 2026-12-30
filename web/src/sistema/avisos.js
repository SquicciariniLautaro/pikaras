// Mensajes cortos que aparecen abajo de la pantalla al hacer algo.
let actual = null
let reloj = null
const oyentes = new Set()

export function avisar(texto, tipo = 'ok') {
  actual = { texto, tipo, id: Date.now() }
  clearTimeout(reloj)
  reloj = setTimeout(cerrarAviso, tipo === 'error' ? 7000 : 3500)
  for (const f of oyentes) f()
}

export function cerrarAviso() {
  actual = null
  for (const f of oyentes) f()
}

export const avisos = {
  suscribir(f) {
    oyentes.add(f)
    return () => oyentes.delete(f)
  },
  leer: () => actual,
}
