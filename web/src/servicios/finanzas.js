// Numeros para la Casa Central. Solo leen la base: no cambian nada.
import { CANALES, LOCALES, UBICACIONES } from '../datos/locales.js'

const DIA = 24 * 3600 * 1000

export function inicioDelDia(fecha = new Date()) {
  const d = new Date(fecha)
  d.setHours(0, 0, 0, 0)
  return d
}

// "Ultimos N dias" incluye hoy.
export function haceDias(dias, hoy = new Date()) {
  const d = inicioDelDia(hoy)
  d.setDate(d.getDate() - (dias - 1))
  return d
}

function pagosSinEnvio({ partes, envio }) {
  const deMercadoPago = Math.min(envio, partes.mercadoPago)
  return { mercadopago: partes.mercadoPago - deMercadoPago, transferencia: partes.transferencia - (envio - deMercadoPago) }
}

// Ventas de los locales y de la tienda online con la misma forma. Lo online
// cuenta desde que esta pago y sin el envio, que es plata del correo.
export function operaciones(b) {
  const deLocales = b.ventas.filter((v) => !v.anulada).map((v) => ({
    fecha: v.fecha, canal: v.canal, total: v.total, pagos: v.pagos, items: v.items, esVenta: v.tipo === 'venta',
  }))
  const online = b.pedidos.filter((p) => !['pendiente', 'cancelado'].includes(p.estado)).map((p) => ({
    fecha: p.fecha, canal: 'online', total: p.cuentas.total - p.cuentas.envio, items: p.items, esVenta: true,
    pagos: pagosSinEnvio(p.cuentas),
  }))
  return [...deLocales, ...online]
}

const costoDe = (op) => op.items.reduce((s, i) => s + i.costo * i.cantidad, 0)
const unidadesDe = (op) => op.items.reduce((s, i) => s + i.cantidad, 0)

export function resumen(b, desde, hasta = new Date(Date.now() + DIA)) {
  const adentro = (f) => new Date(f) >= desde && new Date(f) < hasta
  const ops = operaciones(b).filter((o) => adentro(o.fecha))
  const gastos = b.gastos.filter((g) => adentro(g.fecha))
  const porCanal = CANALES.map((c) => {
    const suyas = ops.filter((o) => o.canal === c.id)
    const vendido = suyas.reduce((s, o) => s + o.total, 0)
    const costo = suyas.reduce((s, o) => s + costoDe(o), 0)
    const gasto = gastos.filter((g) => g.canal === c.id).reduce((s, g) => s + g.monto, 0)
    return {
      ...c, vendido, costo, gasto, ganancia: vendido - costo - gasto,
      ventas: suyas.filter((o) => o.esVenta).length, unidades: suyas.reduce((s, o) => s + unidadesDe(o), 0),
    }
  })
  const total = porCanal.reduce((t, c) => {
    for (const k of ['vendido', 'costo', 'gasto', 'ganancia', 'ventas', 'unidades']) t[k] += c[k]
    return t
  }, { vendido: 0, costo: 0, gasto: 0, ganancia: 0, ventas: 0, unidades: 0 })
  const medios = {}
  for (const o of ops) for (const [m, n] of Object.entries(o.pagos)) medios[m] = (medios[m] ?? 0) + n
  return { porCanal, total, medios }
}

export function porDia(b, dias, hoy = new Date()) {
  const inicio = haceDias(dias, hoy)
  const lista = Array.from({ length: dias }, (_, i) => {
    const fecha = new Date(inicio)
    fecha.setDate(fecha.getDate() + i)
    return { fecha, total: 0, canales: Object.fromEntries(CANALES.map((c) => [c.id, 0])) }
  })
  const lugar = new Map(lista.map((d, i) => [d.fecha.getTime(), i]))
  for (const o of operaciones(b)) {
    const i = lugar.get(inicioDelDia(o.fecha).getTime())
    if (i === undefined) continue
    lista[i].total += o.total
    lista[i].canales[o.canal] += o.total
  }
  return lista
}

export function masVendidas(b, desde) {
  const cuenta = new Map()
  for (const o of operaciones(b)) {
    if (new Date(o.fecha) < desde) continue
    for (const i of o.items) {
      const c = cuenta.get(i.prendaId) ?? { unidades: 0, vendido: 0 }
      c.unidades += i.cantidad
      c.vendido += i.precio * i.cantidad
      cuenta.set(i.prendaId, c)
    }
  }
  return [...cuenta].map(([id, c]) => ({ prenda: b.prendas.find((p) => p.id === id), ...c }))
    .filter((x) => x.prenda && x.unidades > 0).sort((a, z) => z.unidades - a.unidades)
}

export function unidadesEn(b, prendaId, ubicacionId) {
  const lugares = ubicacionId ? [ubicacionId] : UBICACIONES.map((u) => u.id)
  return lugares.reduce((s, u) => s + Object.values(b.stock[u]?.[prendaId] ?? {}).reduce((t, e) => t + e.disponible + e.apartado, 0), 0)
}

// Plata parada: prendas con stock que no vendieron nada en los ultimos dias.
export function sinVender(b, dias) {
  const vendidas = new Set(masVendidas(b, haceDias(dias)).map((x) => x.prenda.id))
  return b.prendas.map((prenda) => ({ prenda, unidades: unidadesEn(b, prenda.id) }))
    .filter((x) => x.unidades > 0 && !vendidas.has(x.prenda.id))
    .map((x) => ({ ...x, costo: x.unidades * x.prenda.costo }))
    .sort((a, z) => z.costo - a.costo)
}

export function valorDelStock(b) {
  return UBICACIONES.map((u) => {
    let unidades = 0
    let costo = 0
    for (const p of b.prendas) {
      const n = unidadesEn(b, p.id, u.id)
      unidades += n
      costo += n * p.costo
    }
    return { ...u, unidades, costo }
  })
}

// Cuando un local vende una prenda que puso otro, le debe el precio mayorista.
// Lo que sale del deposito no genera deuda. La venta online de una prenda de un
// local tambien se le reconoce a ese local.
export function cuentasEntreLocales(b) {
  const debe = {}
  const sumar = (de, a, monto) => {
    if (de === a || a === 'deposito') return
    debe[`${de}|${a}`] = (debe[`${de}|${a}`] ?? 0) + monto
  }
  for (const v of b.ventas) if (!v.anulada) for (const i of v.items) sumar(v.canal, i.origen, i.mayorista * i.cantidad)
  for (const p of b.pedidos) {
    if (['pendiente', 'cancelado'].includes(p.estado)) continue
    for (const i of p.items) for (const o of i.origenes) sumar('online', o.ubicacionId, i.mayorista * o.cantidad)
  }
  for (const a of b.arreglos) sumar(a.debe, a.aQuien, -a.monto)
  // Si dos locales se deben entre si, queda solo la diferencia.
  const saldos = []
  const nombres = [...LOCALES.map((l) => l.id), 'online']
  nombres.forEach((x, i) => nombres.slice(i + 1).forEach((y) => {
    const neto = (debe[`${x}|${y}`] ?? 0) - (debe[`${y}|${x}`] ?? 0)
    if (neto > 0) saldos.push({ debe: x, aQuien: y, monto: neto })
    if (neto < 0) saldos.push({ debe: y, aQuien: x, monto: -neto })
  }))
  return saldos.sort((a, z) => z.monto - a.monto)
}
