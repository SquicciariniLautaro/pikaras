// Cobro simple: las reglas y las cuentas, sin React ni navegador (npm run probar).
// La prenda se escribe a mano, sin codigo ni stock. No tiene nada que ver con los
// datos de ejemplo del resto del boceto: aca se anotan ventas de verdad.
//
// { version, ultimoNumero, jornadas: [{ id, apertura, cierre, fondo, ventas }] }
// Una jornada va desde que se abre la caja hasta que se cierra.
import { ErrorDeRegla } from './reglas.js'

function fallar(mensaje) {
  throw new ErrorDeRegla(mensaje)
}

const ahora = () => new Date().toISOString()
const entero = (n) => Number.isInteger(n) && n > 0
const montoValido = (n) => Number.isInteger(n) && n >= 0

export const MEDIOS_COBRO = [
  { id: 'efectivo', nombre: 'Efectivo' },
  { id: 'transferencia', nombre: 'Transferencia' },
  { id: 'combinado', nombre: 'Combinado' },
]

export function cobroVacio() {
  return { version: 1, ultimoNumero: 0, jornadas: [] }
}

export function jornadaAbierta(b) {
  return b.jornadas.find((j) => !j.cierre) ?? null
}

export function buscarVenta(b, numero) {
  for (const j of b.jornadas) {
    const venta = j.ventas.find((v) => v.numero === numero)
    if (venta) return venta
  }
  return null
}

/* ---------- Acciones ---------- */

export function abrirJornada(b, { fondo }) {
  if (jornadaAbierta(b)) fallar('La caja ya está abierta.')
  if (!montoValido(fondo)) fallar('Escribí con cuánto cambio arrancás. Si no hay, poné 0.')
  const apertura = ahora()
  const id = String((b.jornadas.at(-1) ? Number(b.jornadas.at(-1).id) : 0) + 1)
  b.jornadas.push({ id, apertura, cierre: null, fondo, ventas: [] })
  return { id }
}

export function cobrarVenta(b, { items, medio, efectivo }) {
  const jornada = jornadaAbierta(b) ?? fallar('Abrí la caja para poder cobrar.')
  if (!items.length) fallar('Anotá por lo menos una prenda.')
  const limpios = items.map((i) => {
    const prenda = i.prenda.trim().replace(/\s+/g, ' ')
    if (!prenda) fallar('Escribí qué prenda se vendió.')
    if (!entero(i.cantidad)) fallar(`Revisá la cantidad de "${prenda}".`)
    if (!entero(i.precio)) fallar(`Falta el precio de "${prenda}".`)
    return { prenda, cantidad: i.cantidad, precio: i.precio }
  })
  const total = totalDe(limpios)
  let pagos
  if (medio === 'efectivo') pagos = { efectivo: total, transferencia: 0 }
  else if (medio === 'transferencia') pagos = { efectivo: 0, transferencia: total }
  else if (medio === 'combinado') {
    if (!entero(efectivo)) fallar('Escribí cuánto paga en efectivo.')
    if (efectivo >= total) fallar('La parte en efectivo tiene que ser menor que el total.')
    pagos = { efectivo, transferencia: total - efectivo }
  } else fallar('Elegí cómo paga: efectivo, transferencia o combinado.')

  b.ultimoNumero += 1
  jornada.ventas.push({ numero: b.ultimoNumero, fecha: ahora(), items: limpios, total, pagos, anulada: null })
  return { numero: b.ultimoNumero, total }
}

// La venta anulada queda a la vista, tachada, pero no suma.
export function anularVenta(b, { numero }) {
  const jornada = jornadaAbierta(b)
  const venta = jornada?.ventas.find((v) => v.numero === numero)
  if (!venta) fallar('Solo se anulan ventas de la caja que está abierta.')
  if (venta.anulada) fallar('Esa venta ya estaba anulada.')
  venta.anulada = ahora()
}

export function cerrarJornada(b) {
  const jornada = jornadaAbierta(b) ?? fallar('La caja ya está cerrada.')
  jornada.cierre = ahora()
  return { id: jornada.id }
}

/* ---------- Cuentas ---------- */

export function totalDe(items) {
  return items.reduce((s, i) => s + i.cantidad * i.precio, 0)
}

export function medioDe({ pagos }) {
  if (pagos.efectivo && pagos.transferencia) return 'combinado'
  return pagos.efectivo ? 'efectivo' : 'transferencia'
}

const sinTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function resumenJornada(jornada) {
  const ventas = jornada.ventas.filter((v) => !v.anulada)
  const suma = (f) => ventas.reduce((s, v) => s + f(v), 0)
  // "Pantalón azul" y "pantalon azul" son la misma prenda.
  const productos = new Map()
  for (const i of ventas.flatMap((v) => v.items)) {
    const p = productos.get(sinTildes(i.prenda)) ?? { prenda: i.prenda, cantidad: 0, total: 0 }
    p.cantidad += i.cantidad
    p.total += i.cantidad * i.precio
    productos.set(sinTildes(i.prenda), p)
  }
  const efectivo = suma((v) => v.pagos.efectivo)
  return {
    ventas: ventas.length,
    prendas: suma((v) => v.items.reduce((s, i) => s + i.cantidad, 0)),
    total: suma((v) => v.total),
    efectivo,
    transferencia: suma((v) => v.pagos.transferencia),
    enCajon: jornada.fondo + efectivo,
    productos: [...productos.values()].sort((a, z) => z.cantidad - a.cantidad || z.total - a.total),
  }
}

// Un renglon por prenda vendida, lo ultimo arriba.
export function renglonesDe(jornada) {
  return [...jornada.ventas].reverse().flatMap((venta) => venta.items.map((item, n) => ({ ...item, venta, clave: `${venta.numero}-${n}` })))
}

// Nombres ya usados, para sugerirlos mientras se escribe.
export function prendasUsadas(b, maximo = 200) {
  const vistas = new Map()
  for (const j of [...b.jornadas].reverse()) {
    for (const r of renglonesDe(j)) {
      if (!vistas.has(sinTildes(r.prenda))) vistas.set(sinTildes(r.prenda), r.prenda)
      if (vistas.size >= maximo) return [...vistas.values()]
    }
  }
  return [...vistas.values()]
}

/* ---------- Copias ---------- */

// Planilla que Excel en castellano abre con doble clic. El pago va solo en el
// primer renglon de cada venta, asi las columnas se pueden sumar.
export function planillaDe(jornada) {
  const celda = (v) => {
    const t = String(v)
    return typeof v === 'number' ? t : `"${(/^[=+\-@\t]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`
  }
  const filas = [['Fecha', 'Hora', 'Venta', 'Prenda', 'Cantidad', 'Precio', 'Total', 'Efectivo', 'Transferencia']]
  for (const v of jornada.ventas.filter((x) => !x.anulada)) {
    const f = new Date(v.fecha)
    v.items.forEach((i, n) => filas.push([
      f.toLocaleDateString('es-AR'), f.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }), v.numero,
      i.prenda, i.cantidad, i.precio, i.cantidad * i.precio, n ? '' : v.pagos.efectivo, n ? '' : v.pagos.transferencia,
    ]))
  }
  return '\ufeff' + filas.map((f) => f.map(celda).join(';')).join('\r\n')
}

// Revisa que lo guardado (o un archivo de copia) sea del cobro y este sano.
export function leerCopia(texto) {
  let d = null
  try {
    d = JSON.parse(texto)
  } catch {
    // Queda en null y falla abajo.
  }
  const fecha = (f) => typeof f === 'string' && !Number.isNaN(Date.parse(f))
  const ventaSana = (v) => entero(v?.numero) && v.numero <= d.ultimoNumero && fecha(v.fecha) && (v.anulada === null || fecha(v.anulada))
    && Array.isArray(v.items) && v.items.length > 0
    && v.items.every((i) => typeof i?.prenda === 'string' && entero(i.cantidad) && entero(i.precio))
    && montoValido(v.pagos?.efectivo) && montoValido(v.pagos?.transferencia)
    && v.total === totalDe(v.items) && v.total === v.pagos.efectivo + v.pagos.transferencia
  const sana = d?.version === 1 && montoValido(d.ultimoNumero) && Array.isArray(d.jornadas)
    && d.jornadas.every((j) => typeof j?.id === 'string' && fecha(j.apertura) && (j.cierre === null || fecha(j.cierre))
      && montoValido(j.fondo) && Array.isArray(j.ventas) && j.ventas.every(ventaSana))
    && d.jornadas.filter((j) => !j.cierre).length <= 1
  if (!sana) fallar('Ese archivo no es una copia del cobro, o está dañado.')
  return d
}
