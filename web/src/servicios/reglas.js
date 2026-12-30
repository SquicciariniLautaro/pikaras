// Las reglas del negocio, sin React ni navegador, para poder probarlas solas
// (npm run probar). Cada regla recibe la base y los datos de la accion, y o se
// aplica entera o falla con un mensaje claro y no cambia nada. En el sistema real
// cada una es una funcion de la base de datos: por eso controlan aca quien puede
// hacer que, y no solo escondiendo botones.
//
// `quien` = { puerta, nombre }. La puerta es 'central', el id de un local o 'tienda'.
import { esLocal, ubicacion } from '../datos/locales.js'
import { subtotal, totales } from './precios.js'
import { mejorPromo } from './promos.js'

export class ErrorDeRegla extends Error {}

function fallar(mensaje) {
  throw new ErrorDeRegla(mensaje)
}

// Corre una regla sobre una copia: si falla, la base original queda intacta.
export function aplicar(base, regla, datos) {
  const copia = structuredClone(base)
  const resultado = regla(copia, datos)
  return [copia, resultado]
}

const ahora = () => new Date().toISOString()

function siguiente(b, tipo) {
  b.contadores[tipo] = (b.contadores[tipo] ?? 0) + 1
  return b.contadores[tipo]
}

const entero = (n) => Number.isInteger(n) && n > 0

/* ---------- Permisos ---------- */

function exigirCentral(quien) {
  if (quien?.puerta !== 'central') fallar('Eso solo se puede hacer desde la Casa Central.')
}

function exigirLocal(quien, localId) {
  if (quien?.puerta === 'central') fallar('La Casa Central no vende ni cobra: eso se hace en cada local.')
  if (!esLocal(localId) || quien?.puerta !== localId) fallar('Esa operación es de otro local.')
}

// El resultado de los arqueos y cierres es solo para administradores: la Casa
// Central y las personas de un local a las que ella les dio el permiso.
export function esAdministrador(b, quien) {
  return quien?.puerta === 'central' || (b.administradores ?? []).some((a) => a.localId === quien?.puerta && a.nombre === quien?.nombre)
}

export function darAdministrador(b, { quien, localId, nombre, tiene }) {
  exigirCentral(quien)
  if (!ubicacion(localId)?.equipo?.includes(nombre)) fallar('Esa persona no trabaja en ese local.')
  b.administradores = (b.administradores ?? []).filter((a) => a.localId !== localId || a.nombre !== nombre)
  if (tiene) b.administradores.push({ localId, nombre })
}

// El deposito no tiene mostrador: lo maneja la Casa Central.
const puertaDe = (ubicacionId) => (ubicacionId === 'deposito' ? 'central' : ubicacionId)

function exigirPuertaDe(quien, ubicacionId) {
  if (quien?.puerta !== puertaDe(ubicacionId)) fallar(`Eso lo tiene que confirmar ${ubicacion(ubicacionId).nombre}.`)
}

/* ---------- Stock ---------- */

export function buscarPrenda(b, id) {
  return b.prendas.find((p) => p.id === id) ?? fallar('Esa prenda no existe.')
}

export function existencia(b, ubicacionId, prendaId, talle) {
  return b.stock[ubicacionId]?.[prendaId]?.[talle] ?? { disponible: 0, apartado: 0 }
}

export function disponibleEn(b, ubicacionId, prendaId) {
  return Object.values(b.stock[ubicacionId]?.[prendaId] ?? {}).reduce((s, e) => s + e.disponible, 0)
}

// Unico lugar que cambia existencias. Nunca deja un numero negativo y siempre
// escribe el movimiento en el libro.
function mover(b, { ubicacionId, prendaId, talle, disponible = 0, apartado = 0, motivo, quien, ref = '' }) {
  const prenda = buscarPrenda(b, prendaId)
  if (!prenda.talles.includes(talle)) fallar(`${prenda.nombre} no viene en talle ${talle}.`)
  const actual = existencia(b, ubicacionId, prendaId, talle)
  const nuevo = { disponible: actual.disponible + disponible, apartado: actual.apartado + apartado }
  if (nuevo.disponible < 0) {
    fallar(`En ${ubicacion(ubicacionId).nombre} ${actual.disponible === 0 ? 'ya no queda' : `solo queda${actual.disponible === 1 ? '' : 'n'} ${actual.disponible} de`} ${prenda.nombre} en talle ${talle}.`)
  }
  if (nuevo.apartado < 0) fallar('No hay unidades apartadas para esa operación.')
  b.stock[ubicacionId] ??= {}
  b.stock[ubicacionId][prendaId] ??= {}
  b.stock[ubicacionId][prendaId][talle] = nuevo
  b.movimientos.unshift({
    id: siguiente(b, 'movimiento'), fecha: ahora(), ubicacionId, prendaId, talle,
    disponible, apartado, motivo, quien: quien?.nombre ?? '', ref,
  })
  // En la demo se guardan los ultimos; en el sistema real no se borra ninguno.
  if (b.movimientos.length > 500) b.movimientos.length = 500
}

// Mercaderia nueva: suma stock y promedia el costo con lo que ya habia.
export function ingresarMercaderia(b, { quien, ubicacionId, prendaId, cantidades, costo }) {
  exigirCentral(quien)
  const prenda = buscarPrenda(b, prendaId)
  const entradas = Object.entries(cantidades).filter(([, n]) => n > 0)
  if (!entradas.length) fallar('Poné cuántas entran en al menos un talle.')
  if (!entradas.every(([, n]) => entero(n))) fallar('Las cantidades tienen que ser números enteros.')
  if (!(costo > 0)) fallar('Falta el costo por unidad.')
  const habia = Object.values(b.stock).reduce(
    (s, porPrenda) => s + Object.values(porPrenda[prendaId] ?? {}).reduce((t, e) => t + e.disponible + e.apartado, 0), 0)
  const entran = entradas.reduce((s, [, n]) => s + n, 0)
  prenda.costo = Math.round((prenda.costo * habia + costo * entran) / (habia + entran))
  for (const [talle, n] of entradas) {
    mover(b, { ubicacionId, prendaId, talle, disponible: n, motivo: 'Ingreso de mercadería', quien })
  }
  return { entran, costo: prenda.costo }
}

// Conteo: se escribe lo que hay de verdad y queda la diferencia en el libro.
export function contar(b, { quien, ubicacionId, prendaId, talle, real, motivo }) {
  exigirCentral(quien)
  if (!Number.isInteger(real) || real < 0) fallar('Escribí cuántas hay de verdad.')
  const diferencia = real - existencia(b, ubicacionId, prendaId, talle).disponible
  b.alertas = b.alertas.filter((a) => !(a.ubicacionId === ubicacionId && a.prendaId === prendaId && a.talle === talle))
  if (diferencia === 0) return { diferencia }
  mover(b, { ubicacionId, prendaId, talle, disponible: diferencia, motivo: motivo || 'Conteo', quien })
  return { diferencia }
}

export function guardarPrenda(b, { quien, prenda }) {
  exigirCentral(quien)
  if (!prenda.nombre?.trim()) fallar('Falta el nombre de la prenda.')
  if (!prenda.talles?.length) fallar('Elegí al menos un talle.')
  if (!(prenda.precio > 0) || !(prenda.precioMayorista > 0) || !(prenda.costo > 0)) fallar('Completá costo, precio mayorista y precio minorista.')
  if (prenda.precioMayorista < prenda.costo) fallar('El precio mayorista queda por debajo del costo.')
  if (prenda.precio < prenda.precioMayorista) fallar('El precio minorista queda por debajo del mayorista.')
  if (prenda.id) {
    Object.assign(buscarPrenda(b, prenda.id), prenda)
    return { id: prenda.id }
  }
  if (!prenda.foto) fallar('Falta la foto.')
  const numero = b.prendas.reduce((max, p) => Math.max(max, Number(p.codigo)), 100) + 1
  const id = `prenda-${numero}`
  b.prendas.unshift({ ...prenda, id, codigo: String(numero).padStart(4, '0'), nuevo: true })
  return { id }
}

/* ---------- Traslados entre depositos y locales ---------- */

export function crearTraslado(b, { quien, desde, hasta, items }) {
  exigirCentral(quien)
  if (desde === hasta) fallar('Elegí dos lugares distintos.')
  if (!items.length) fallar('Agregá al menos una prenda.')
  const numero = `TR-${siguiente(b, 'traslado')}`
  for (const i of items) {
    if (!entero(i.cantidad)) fallar('Las cantidades tienen que ser números enteros.')
    mover(b, { ubicacionId: desde, prendaId: i.prendaId, talle: i.talle, disponible: -i.cantidad, apartado: i.cantidad, motivo: `Apartada para mandar a ${ubicacion(hasta).corto}`, quien, ref: numero })
  }
  b.traslados.unshift({ numero, fecha: ahora(), desde, hasta, items, estado: 'a-enviar', historial: [{ estado: 'a-enviar', fecha: ahora(), quien: quien.nombre }] })
  return { numero }
}

const buscarTraslado = (b, numero) => b.traslados.find((t) => t.numero === numero) ?? fallar('No existe ese traslado.')

export function enviarTraslado(b, { quien, numero }) {
  const t = buscarTraslado(b, numero)
  exigirPuertaDe(quien, t.desde)
  if (t.estado !== 'a-enviar') fallar('Ese traslado ya salió.')
  for (const i of t.items) {
    mover(b, { ubicacionId: t.desde, prendaId: i.prendaId, talle: i.talle, apartado: -i.cantidad, motivo: `En camino a ${ubicacion(t.hasta).corto}`, quien, ref: numero })
  }
  t.estado = 'en-camino'
  t.historial.push({ estado: t.estado, fecha: ahora(), quien: quien.nombre })
}

// recibidas: cuantas llegaron de cada renglon. Si faltan, queda anotado.
export function recibirTraslado(b, { quien, numero, recibidas }) {
  const t = buscarTraslado(b, numero)
  exigirPuertaDe(quien, t.hasta)
  if (t.estado !== 'en-camino') fallar('Ese traslado no está en camino.')
  let faltan = 0
  t.items.forEach((i, n) => {
    const llegaron = recibidas?.[n] ?? i.cantidad
    if (!Number.isInteger(llegaron) || llegaron < 0 || llegaron > i.cantidad) fallar(`Revisá la cantidad: se mandaron ${i.cantidad}.`)
    i.recibidas = llegaron
    faltan += i.cantidad - llegaron
    if (llegaron) mover(b, { ubicacionId: t.hasta, prendaId: i.prendaId, talle: i.talle, disponible: llegaron, motivo: `Llegó de ${ubicacion(t.desde).corto}`, quien, ref: numero })
  })
  t.estado = 'recibido'
  t.faltan = faltan
  t.historial.push({ estado: t.estado, fecha: ahora(), quien: quien.nombre })
  return { faltan }
}

export function cancelarTraslado(b, { quien, numero }) {
  exigirCentral(quien)
  const t = buscarTraslado(b, numero)
  if (t.estado !== 'a-enviar') fallar('Ya salió: hay que esperar a que llegue.')
  for (const i of t.items) {
    mover(b, { ubicacionId: t.desde, prendaId: i.prendaId, talle: i.talle, disponible: i.cantidad, apartado: -i.cantidad, motivo: 'Traslado cancelado', quien, ref: numero })
  }
  t.estado = 'cancelado'
  t.historial.push({ estado: t.estado, fecha: ahora(), quien: quien.nombre })
}

/* ---------- Caja (cada local la suya) ---------- */

export function cajaAbierta(b, localId) {
  return b.cajas.find((c) => c.localId === localId && !c.cierre)
}

export function efectivoEsperado(caja) {
  return caja.fondo
    + caja.cobros.filter((c) => c.medio === 'efectivo').reduce((s, c) => s + c.monto, 0)
    + caja.movimientos.reduce((s, m) => s + (m.tipo === 'ingreso' ? m.monto : -m.monto), 0)
}

export function abrirCaja(b, { quien, localId, fondo }) {
  exigirLocal(quien, localId)
  if (cajaAbierta(b, localId)) fallar('La caja ya está abierta.')
  if (!(fondo >= 0)) fallar('Escribí con cuánto cambio arrancás.')
  b.cajas.unshift({ id: siguiente(b, 'caja'), localId, apertura: ahora(), abrio: quien.nombre, fondo, cobros: [], movimientos: [], arqueos: [], cierre: null })
}

export function moverCaja(b, { quien, localId, tipo, monto, motivo }) {
  exigirLocal(quien, localId)
  const caja = cajaAbierta(b, localId) ?? fallar('Primero abrí la caja.')
  if (!(monto > 0)) fallar('Escribí el monto.')
  if (!motivo?.trim()) fallar('Escribí para qué es.')
  if (tipo !== 'ingreso' && monto > efectivoEsperado(caja)) fallar('No hay tanto efectivo en la caja.')
  caja.movimientos.push({ tipo, monto, motivo: motivo.trim(), fecha: ahora(), quien: quien.nombre })
  if (tipo === 'gasto') {
    b.gastos.unshift({ id: siguiente(b, 'gasto'), fecha: ahora(), canal: localId, concepto: motivo.trim(), monto, deCaja: true })
  }
}

export const BILLETES = [20000, 10000, 2000, 1000, 500, 200, 100]

// Contar el efectivo sin cerrar. Lo hace cualquiera que atienda ese local, o el
// administrador desde la Casa Central. Queda anotado para siempre: no hay regla
// para borrarlo ni corregirlo, solo se puede hacer otro.
export function hacerArqueo(b, { quien, localId, contado, billetes = null, nota = '' }) {
  if (quien?.puerta !== 'central') exigirLocal(quien, localId)
  const caja = cajaAbierta(b, localId) ?? fallar('La caja está cerrada: no hay nada para contar.')
  const arqueo = { id: siguiente(b, 'arqueo'), fecha: ahora(), quien: quien.nombre, ...recuento(caja, { contado, billetes, nota }) }
  caja.arqueos = [...(caja.arqueos ?? []), arqueo]
  return { diferencia: esAdministrador(b, quien) ? arqueo.diferencia : null }
}

export function cerrarCaja(b, { quien, localId, contado, billetes = null, nota = '' }) {
  exigirLocal(quien, localId)
  const caja = cajaAbierta(b, localId) ?? fallar('La caja ya está cerrada.')
  Object.assign(caja, { ...recuento(caja, { contado, billetes, nota }), cierre: ahora(), cerro: quien.nombre })
  return { diferencia: esAdministrador(b, quien) ? caja.diferencia : null }
}

// Si se contaron billetes, el total sale de ahi y no de lo que diga la pantalla.
function recuento(caja, { contado, billetes, nota }) {
  if (billetes && Object.entries(billetes).some(([valor, n]) => !(BILLETES.includes(Number(valor)) || valor === 'otros') || !Number.isInteger(n) || n < 0)) fallar('Revisá la cantidad de billetes.')
  const total = billetes ? totalBilletes(billetes) : contado
  if (!Number.isInteger(total) || total < 0) fallar('Contá el efectivo y escribí el total.')
  const esperado = efectivoEsperado(caja)
  return { contado: total, billetes, esperado, diferencia: total - esperado, nota: nota.trim() }
}

// "otros" son las monedas y los billetes chicos, ya sumados en pesos.
export function totalBilletes(billetes) {
  return Object.entries(billetes).reduce((s, [valor, n]) => s + (valor === 'otros' ? n : Number(valor) * n), 0)
}

// Arqueos y cierres juntos, del mas nuevo al mas viejo. Sin local: los de todos.
// Quien no es administrador no recibe nada; desde un local, solo los de ese local.
export function controlesDeCaja(b, quien, localId) {
  if (!esAdministrador(b, quien)) return []
  const cual = quien.puerta === 'central' ? localId : quien.puerta
  return b.cajas.filter((c) => !cual || c.localId === cual).flatMap((c) => [
    ...(c.arqueos ?? []).map((a) => ({ ...a, clave: `a${a.id}`, tipo: 'arqueo', localId: c.localId })),
    ...(c.cierre ? [{ clave: `c${c.id}`, tipo: 'cierre', localId: c.localId, fecha: c.cierre, quien: c.cerro, contado: c.contado, esperado: c.esperado, diferencia: c.diferencia, billetes: c.billetes, nota: c.nota }] : []),
  ]).sort((x, y) => new Date(y.fecha) - new Date(x.fecha))
}

function cobrar(b, { localId, pagos, concepto, ref }) {
  const caja = cajaAbierta(b, localId) ?? fallar('Primero abrí la caja.')
  for (const [medio, monto] of Object.entries(pagos)) {
    if (monto) caja.cobros.push({ medio, monto, concepto, ref, fecha: ahora() })
  }
}

const sumar = (pagos) => Object.values(pagos).reduce((s, n) => s + (n || 0), 0)

/* ---------- Ventas en el local ---------- */

// El mayorista vende a precio mayorista; todos los demas, al minorista.
export function precioDe(prenda, canal) {
  return canal === 'mayorista' ? prenda.precioMayorista : prenda.precio
}

// Precio, promo y total salen siempre de la base, nunca de la pantalla.
export function cotizar(b, { canal, items, codigo }) {
  const conPrenda = items.map((i) => {
    if (!entero(i.cantidad)) fallar('Las cantidades tienen que ser números enteros.')
    const prenda = buscarPrenda(b, i.prendaId)
    return { ...i, prenda, precio: precioDe(prenda, canal) }
  })
  const bruto = subtotal(conPrenda)
  const { promo, descuento } = mejorPromo(b.promos, conPrenda, { canal, codigo })
  return { items: conPrenda, bruto, promo, descuento, total: bruto - descuento }
}

function usarPromo(b, promo) {
  if (promo) b.promos.find((p) => p.id === promo.id).usos++
}

function renglon({ prenda, talle, cantidad, precio }, origen) {
  return { prendaId: prenda.id, talle, cantidad, precio, costo: prenda.costo, mayorista: prenda.precioMayorista, origen }
}

export function vender(b, { quien, localId, items, pagos, codigo, clienta = '' }) {
  exigirLocal(quien, localId)
  if (!items.length) fallar('Agregá al menos una prenda.')
  const c = cotizar(b, { canal: localId, items, codigo })
  if (Object.values(pagos).some((n) => n < 0)) fallar('Revisá los montos del cobro.')
  if (sumar(pagos) !== c.total) fallar('Lo cobrado no coincide con el total.')
  const numero = `V-${siguiente(b, 'venta')}`
  for (const i of c.items) {
    mover(b, { ubicacionId: localId, prendaId: i.prendaId, talle: i.talle, disponible: -i.cantidad, motivo: 'Venta', quien, ref: numero })
  }
  cobrar(b, { localId, pagos, concepto: `Venta ${numero}`, ref: numero })
  usarPromo(b, c.promo)
  b.ventas.unshift({
    numero, tipo: 'venta', fecha: ahora(), canal: localId, vendio: quien.nombre, clienta,
    items: c.items.map((i) => renglon(i, localId)),
    bruto: c.bruto, descuento: c.descuento, promo: c.promo?.nombre ?? null, total: c.total, pagos,
  })
  return { numero }
}

// Cambio o devolucion de una prenda, comprada en cualquiera de los locales. La
// que vuelve entra al stock del local que atiende.
export function cambiar(b, { quien, localId, numero, indice, nueva, medio }) {
  exigirLocal(quien, localId)
  if (!cajaAbierta(b, localId)) fallar('Primero abrí la caja.')
  const venta = b.ventas.find((v) => v.numero === numero) ?? fallar('No existe esa venta.')
  if (venta.anulada) fallar('Esa venta está anulada.')
  const pedido = b.pedidosLocales.find((p) => p.numero === venta.pedidoLocal)
  if (pedido && pedido.estado !== 'entregado') fallar('Esa prenda todavía no se le entregó a la clienta.')
  const item = venta.items[indice]
  if (!item || item.cantidad <= 0) fallar('Elegí qué prenda devuelve.')
  if ((item.devueltas ?? 0) >= item.cantidad) fallar('Esa prenda ya se cambió.')
  const pagado = venta.bruto ? Math.round((item.precio * venta.total) / venta.bruto) : item.precio
  const cambio = `V-${siguiente(b, 'venta')}`
  item.devueltas = (item.devueltas ?? 0) + 1
  mover(b, { ubicacionId: localId, prendaId: item.prendaId, talle: item.talle, disponible: 1, motivo: nueva ? 'Cambio: vuelve' : 'Devolución', quien, ref: cambio })
  const items = [{ ...item, precio: pagado, cantidad: -1, origen: localId, devueltas: undefined }]
  let valor = 0
  if (nueva) {
    const prenda = buscarPrenda(b, nueva.prendaId)
    // La misma prenda en otro talle o color se cambia sin diferencia de precio.
    valor = prenda.id === item.prendaId ? pagado : precioDe(prenda, localId)
    mover(b, { ubicacionId: localId, prendaId: prenda.id, talle: nueva.talle, disponible: -1, motivo: 'Cambio: se lleva', quien, ref: cambio })
    items.push(renglon({ prenda, talle: nueva.talle, cantidad: 1, precio: valor }, localId))
  }
  const diferencia = valor - pagado
  if (diferencia) cobrar(b, { localId, pagos: { [medio]: diferencia }, concepto: `${nueva ? 'Cambio' : 'Devolución'} de ${numero}`, ref: cambio })
  b.ventas.unshift({
    numero: cambio, tipo: nueva ? 'cambio' : 'devolucion', fecha: ahora(), canal: localId, vendio: quien.nombre, clienta: venta.clienta,
    items, bruto: diferencia, descuento: 0, promo: null, total: diferencia, pagos: diferencia ? { [medio]: diferencia } : {}, de: numero,
  })
  return { numero: cambio, diferencia }
}

/* ---------- Pedidos entre locales ----------
   La venta es del local que atiende; la prenda sale del local que la tiene. */

export const ESTADOS_PEDIDO_LOCAL = {
  pedido: 'Esperando que la manden',
  'no-encontrado': 'No la encontraron',
  'en-camino': 'En camino',
  recibido: 'Llegó, avisar a la clienta',
  entregado: 'Entregada',
  cancelado: 'Cancelado',
}

const buscarPedidoLocal = (b, numero) => b.pedidosLocales.find((p) => p.numero === numero) ?? fallar('No existe ese pedido.')

function pasarPedidoLocal(p, estado, quien) {
  p.estado = estado
  p.historial.push({ estado, fecha: ahora(), quien: quien.nombre, lugar: quien.puerta })
}

// La venta se registra cuando esta todo pago.
function ventaDePedido(b, p, quien) {
  const prenda = buscarPrenda(b, p.prendaId)
  const numero = `V-${siguiente(b, 'venta')}`
  b.ventas.unshift({
    numero, tipo: 'venta', fecha: ahora(), canal: p.local, vendio: quien.nombre, clienta: p.clienta.nombre,
    items: [renglon({ prenda, talle: p.talle, cantidad: 1, precio: p.precio }, p.origen)],
    bruto: p.precio, descuento: p.precio - p.total, promo: p.promo, total: p.total, pagos: { ...p.pagos }, pedidoLocal: p.numero,
  })
  p.venta = numero
}

// cobro: 'todo' | 'sena' | 'nada'. entrega: 'traer' | 'retira' (la busca alla).
export function pedirAOtroLocal(b, { quien, localId, origen, prendaId, talle, clienta, cobro, medio = 'efectivo', monto = 0, entrega = 'traer' }) {
  exigirLocal(quien, localId)
  if (origen === localId) fallar('Esa prenda está en este local.')
  if (!clienta?.nombre?.trim()) fallar('Escribí el nombre de la clienta.')
  if ((clienta.telefono ?? '').replace(/\D/g, '').length < 10) fallar('Escribí el WhatsApp de la clienta para avisarle.')
  if (entrega === 'retira' && !esLocal(origen)) fallar('En el depósito no se atiende al público: hay que hacerla traer.')
  if (entrega === 'retira' && cobro !== 'todo') fallar('Si la retira en el otro local, tiene que quedar paga acá.')
  const c = cotizar(b, { canal: localId, items: [{ prendaId, talle, cantidad: 1 }] })
  const paga = cobro === 'todo' ? c.total : cobro === 'sena' ? monto : 0
  if (cobro === 'sena' && !(monto > 0 && monto < c.total)) fallar('La seña tiene que ser menor al total.')
  const n = siguiente(b, 'pedidoLocal')
  const numero = `PL-${n}`
  mover(b, { ubicacionId: origen, prendaId, talle, disponible: -1, apartado: 1, motivo: `Apartada para ${ubicacion(localId).corto}`, quien, ref: numero })
  if (paga) cobrar(b, { localId, pagos: { [medio]: paga }, concepto: `${cobro === 'todo' ? 'Venta' : 'Seña'} pedido ${numero}`, ref: numero })
  usarPromo(b, c.promo)
  const pedido = {
    numero, fecha: ahora(), local: localId, origen, prendaId, talle, clienta, entrega,
    precio: c.bruto, total: c.total, promo: c.promo?.nombre ?? null,
    pagado: paga, pagos: paga ? { [medio]: paga } : {}, codigo: String(((n * 7919) % 9000) + 1000),
    estado: 'pedido', historial: [{ estado: 'pedido', fecha: ahora(), quien: quien.nombre, lugar: localId }],
  }
  b.pedidosLocales.unshift(pedido)
  if (paga === c.total) ventaDePedido(b, pedido, quien)
  return { numero, codigo: pedido.codigo }
}

export function mandarPedidoLocal(b, { quien, numero }) {
  const p = buscarPedidoLocal(b, numero)
  exigirPuertaDe(quien, p.origen)
  if (p.estado !== 'pedido') fallar('Ese pedido ya no está esperando.')
  if (p.entrega === 'retira') fallar('La clienta la retira acá: entregásela con el código.')
  mover(b, { ubicacionId: p.origen, prendaId: p.prendaId, talle: p.talle, apartado: -1, motivo: `En camino a ${ubicacion(p.local).corto}`, quien, ref: numero })
  pasarPedidoLocal(p, 'en-camino', quien)
}

// No estaba: ese stock esta mal contado. Se saca y se avisa a la Casa Central.
export function noSeEncontro(b, { quien, numero }) {
  const p = buscarPedidoLocal(b, numero)
  exigirPuertaDe(quien, p.origen)
  if (p.estado !== 'pedido') fallar('Ese pedido ya no está esperando.')
  mover(b, { ubicacionId: p.origen, prendaId: p.prendaId, talle: p.talle, apartado: -1, motivo: 'No se encontró: revisar conteo', quien, ref: numero })
  b.alertas.unshift({ id: siguiente(b, 'alerta'), fecha: ahora(), ubicacionId: p.origen, prendaId: p.prendaId, talle: p.talle, numero })
  pasarPedidoLocal(p, 'no-encontrado', quien)
}

export function pedirAOtro(b, { quien, numero, origen }) {
  const p = buscarPedidoLocal(b, numero)
  exigirLocal(quien, p.local)
  if (p.estado !== 'no-encontrado') fallar('Ese pedido ya está en marcha.')
  if (origen === p.local) fallar('Elegí otro local.')
  mover(b, { ubicacionId: origen, prendaId: p.prendaId, talle: p.talle, disponible: -1, apartado: 1, motivo: `Apartada para ${ubicacion(p.local).corto}`, quien, ref: numero })
  p.origen = origen
  p.entrega = 'traer'
  const venta = b.ventas.find((v) => v.numero === p.venta)
  if (venta) venta.items[0].origen = origen
  pasarPedidoLocal(p, 'pedido', quien)
}

export function recibirPedidoLocal(b, { quien, numero }) {
  const p = buscarPedidoLocal(b, numero)
  exigirLocal(quien, p.local)
  if (p.estado !== 'en-camino') fallar('Esa prenda todavía no está en camino.')
  mover(b, { ubicacionId: p.local, prendaId: p.prendaId, talle: p.talle, apartado: 1, motivo: `Llegó de ${ubicacion(p.origen).corto} para una clienta`, quien, ref: numero })
  pasarPedidoLocal(p, 'recibido', quien)
}

export function entregarPedidoLocal(b, { quien, numero, codigo, medio = 'efectivo' }) {
  const p = buscarPedidoLocal(b, numero)
  const retira = p.entrega === 'retira'
  const donde = retira ? p.origen : p.local
  exigirLocal(quien, donde)
  if (p.estado !== (retira ? 'pedido' : 'recibido')) fallar('Esa prenda todavía no se puede entregar.')
  if (retira && String(codigo).trim() !== p.codigo) fallar('El código no coincide con el del ticket.')
  const saldo = p.total - p.pagado
  if (saldo > 0) {
    cobrar(b, { localId: p.local, pagos: { [medio]: saldo }, concepto: `Saldo pedido ${numero}`, ref: numero })
    p.pagos[medio] = (p.pagos[medio] ?? 0) + saldo
    p.pagado = p.total
    ventaDePedido(b, p, quien)
  }
  mover(b, { ubicacionId: donde, prendaId: p.prendaId, talle: p.talle, apartado: -1, motivo: `Entregada (${numero})`, quien, ref: numero })
  pasarPedidoLocal(p, 'entregado', quien)
}

export function cancelarPedidoLocal(b, { quien, numero }) {
  const p = buscarPedidoLocal(b, numero)
  exigirLocal(quien, p.local)
  if (p.estado === 'en-camino') fallar('Está en camino: recibila primero y después cancelá.')
  if (!['pedido', 'no-encontrado', 'recibido'].includes(p.estado)) fallar('Ese pedido ya terminó.')
  if (p.estado === 'pedido') mover(b, { ubicacionId: p.origen, prendaId: p.prendaId, talle: p.talle, disponible: 1, apartado: -1, motivo: 'Pedido cancelado', quien, ref: numero })
  // Si ya habia llegado, queda en el stock de este local.
  if (p.estado === 'recibido') mover(b, { ubicacionId: p.local, prendaId: p.prendaId, talle: p.talle, disponible: 1, apartado: -1, motivo: 'Pedido cancelado: queda en el local', quien, ref: numero })
  if (p.pagado) {
    const devolver = Object.fromEntries(Object.entries(p.pagos).map(([medio, monto]) => [medio, -monto]))
    cobrar(b, { localId: p.local, pagos: devolver, concepto: `Devolución pedido ${numero}`, ref: numero })
  }
  const venta = b.ventas.find((v) => v.numero === p.venta)
  if (venta) venta.anulada = true
  p.pagado = 0
  pasarPedidoLocal(p, 'cancelado', quien)
}

/* ---------- Tienda online ----------
   Los pedidos llegan a la Casa Central. La prenda sale primero del deposito y,
   si se compro desde el catalogo de un local, de ese local. */

export function lugaresDe(canal) {
  return esLocal(canal) ? ['deposito', canal] : ['deposito']
}

export function disponibleOnline(b, canal, prendaId, talle) {
  return lugaresDe(canal).reduce((s, u) => s + existencia(b, u, prendaId, talle).disponible, 0)
}

export function cotizarOnline(b, { canal, items, codigo, entrega, pago, montoTransferencia }) {
  const c = cotizar(b, { canal: esLocal(canal) ? canal : 'online', items, codigo })
  const envio = b.envios.find((e) => e.id === entrega.envioId && e.activo) ?? fallar('Elegí una forma de entrega.')
  const cuentas = totales({
    items: c.items, envio, provincia: entrega.provincia, pago, montoTransferencia,
    descuento: b.ajustes.descuentoTransferencia, promoDescuento: c.descuento,
  })
  return { ...c, envio, cuentas }
}

export function crearPedidoOnline(b, { canal, cliente, clientaId = null, entrega, pago, items, codigo, montoTransferencia }) {
  if (!items.length) fallar('Tu bolsa está vacía.')
  const unidades = items.reduce((s, i) => s + i.cantidad, 0)
  if (canal === 'mayorista' && unidades < b.ajustes.minimoMayorista) fallar(`En el catálogo mayorista la compra mínima es de ${b.ajustes.minimoMayorista} prendas.`)
  const c = cotizarOnline(b, { canal, items, codigo, entrega, pago, montoTransferencia })
  if (c.cuentas.error) fallar(c.cuentas.error)
  if (entrega.envioId === 'retiro' && !esLocal(entrega.localRetiro)) fallar('Elegí en qué local lo retirás.')
  const numero = `PK-${siguiente(b, 'pedido')}`
  const quien = { puerta: 'tienda', nombre: cliente.nombre }
  const renglones = c.items.map((i) => {
    let falta = i.cantidad
    const origenes = []
    for (const u of lugaresDe(canal)) {
      const saca = Math.min(falta, existencia(b, u, i.prendaId, i.talle).disponible)
      if (!saca) continue
      mover(b, { ubicacionId: u, prendaId: i.prendaId, talle: i.talle, disponible: -saca, apartado: saca, motivo: 'Apartada por la tienda online', quien, ref: numero })
      origenes.push({ ubicacionId: u, cantidad: saca })
      falta -= saca
    }
    if (falta) fallar(`Se agotó ${i.prenda.nombre} en talle ${i.talle}. Sacala de la bolsa para seguir.`)
    return { ...renglon(i), nombre: i.prenda.nombre, foto: i.prenda.foto, color: i.prenda.color.nombre, origenes }
  })
  if (c.cuentas.motivoDescuento === 'promo') usarPromo(b, c.promo)
  const estado = pago === 'mercadopago' ? 'pagado' : 'pendiente'
  b.pedidos.unshift({
    numero, fecha: ahora(), canal, clientaId, cliente, entrega, pago: { forma: pago },
    cuentas: { ...c.cuentas, promo: c.cuentas.motivoDescuento === 'promo' ? c.promo.nombre : null },
    items: renglones, estado, seguimiento: '', separado: [], visto: false,
    historial: [{ estado, fecha: ahora() }],
  })
  return { numero }
}

const buscarPedido = (b, numero) => b.pedidos.find((p) => p.numero === numero) ?? fallar('No existe ese pedido.')

// Locales que tienen que separar algo para este pedido y todavia no lo hicieron.
export function faltaSeparar(pedido) {
  const locales = new Set(pedido.items.flatMap((i) => i.origenes.map((o) => o.ubicacionId)).filter(esLocal))
  return [...locales].filter((l) => !pedido.separado.includes(l))
}

export function separarPedido(b, { quien, numero }) {
  const p = buscarPedido(b, numero)
  if (!faltaSeparar(p).includes(quien?.puerta)) fallar('Este local no tiene nada que separar de ese pedido.')
  if (p.estado !== 'pagado') fallar('Todavía no está pago.')
  p.separado.push(quien.puerta)
}

export function pasosPosibles(pedido) {
  return {
    pendiente: ['pagado'],
    pagado: ['preparado'],
    preparado: [pedido.entrega.envioId === 'retiro' ? 'entregado' : 'despachado'],
    despachado: ['entregado'],
  }[pedido.estado] ?? []
}

export function avanzarPedido(b, { quien, numero, estado, seguimiento }) {
  const p = buscarPedido(b, numero)
  const retiraEnLocal = estado === 'entregado' && p.entrega.envioId === 'retiro'
  if (!(retiraEnLocal && quien?.puerta === p.entrega.localRetiro)) exigirCentral(quien)
  if (!pasosPosibles(p).includes(estado)) fallar('Ese pedido no puede pasar a ese estado.')
  if (estado === 'preparado') {
    const faltan = faltaSeparar(p)
    if (faltan.length) fallar(`Falta que ${faltan.map((l) => ubicacion(l).corto).join(' y ')} separe su prenda.`)
    for (const i of p.items) for (const o of i.origenes) {
      mover(b, { ubicacionId: o.ubicacionId, prendaId: i.prendaId, talle: i.talle, apartado: -o.cantidad, motivo: 'Venta online', quien, ref: numero })
    }
  }
  if (estado === 'despachado') p.seguimiento = (seguimiento ?? '').trim()
  p.estado = estado
  p.historial.push({ estado, fecha: ahora() })
}

export function cancelarPedido(b, { quien, numero }) {
  exigirCentral(quien)
  const p = buscarPedido(b, numero)
  if (p.estado === 'cancelado') fallar('Ese pedido ya está cancelado.')
  const salio = !['pendiente', 'pagado'].includes(p.estado)
  for (const i of p.items) for (const o of i.origenes) {
    // Si ya habia salido, la prenda vuelve al deposito.
    if (salio) mover(b, { ubicacionId: 'deposito', prendaId: i.prendaId, talle: i.talle, disponible: o.cantidad, motivo: 'Devolución de la tienda online', quien, ref: numero })
    else mover(b, { ubicacionId: o.ubicacionId, prendaId: i.prendaId, talle: i.talle, disponible: o.cantidad, apartado: -o.cantidad, motivo: 'Pedido online cancelado', quien, ref: numero })
  }
  p.estado = 'cancelado'
  p.historial.push({ estado: 'cancelado', fecha: ahora() })
}

export function acreditarMercadoPago(b, { numero }) {
  buscarPedido(b, numero).pago.mercadoPagoAcreditado = true
}

export function marcarVistos(b, { quien }) {
  exigirCentral(quien)
  for (const p of b.pedidos) p.visto = true
}

// Boton de arrepentimiento: no pide cuenta, solo el numero y el WhatsApp.
export function pedirArrepentimiento(b, { numero, telefono, motivo = '' }) {
  const limpio = (t) => String(t).replace(/\D/g, '').slice(-7)
  const p = b.pedidos.find((x) => x.numero.toUpperCase() === numero.trim().toUpperCase())
  if (!p || limpio(telefono).length < 7 || limpio(p.cliente.telefono) !== limpio(telefono)) fallar('No encontramos un pedido con ese número y ese WhatsApp.')
  if (p.estado === 'cancelado') fallar('Ese pedido ya está cancelado.')
  if (p.arrepentimiento) fallar('Ya recibimos tu pedido de devolución.')
  p.arrepentimiento = { fecha: ahora(), motivo: motivo.trim(), codigo: `AR-${siguiente(b, 'arrepentimiento')}` }
  return { codigo: p.arrepentimiento.codigo }
}

/* ---------- Clientas ---------- */

const correo = (e) => String(e).trim().toLowerCase()

export function registrarClienta(b, { nombre, email, telefono, clave }) {
  if (nombre.trim().split(/\s+/).length < 2) fallar('Escribí tu nombre y apellido.')
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) fallar('Revisá el correo.')
  if (telefono.replace(/\D/g, '').length < 10) fallar('Escribí tu WhatsApp con código de área.')
  if (b.clientas.some((c) => correo(c.email) === correo(email))) fallar('Ya hay una cuenta con ese correo.')
  const id = `c-${siguiente(b, 'clienta')}`
  b.clientas.unshift({ id, nombre: nombre.trim(), email: correo(email), telefono: telefono.trim(), dni: '', clave, direccion: null, favoritos: [], fecha: ahora() })
  return { id }
}

export function buscarPorCorreo(b, email) {
  return b.clientas.find((c) => correo(c.email) === correo(email))
}

// Solo estos datos: nada que llegue de mas puede cambiar otra cosa de la cuenta.
export function actualizarClienta(b, { id, cambios }) {
  const c = b.clientas.find((x) => x.id === id) ?? fallar('No existe esa cuenta.')
  for (const campo of ['nombre', 'telefono', 'dni', 'direccion']) if (campo in cambios) c[campo] = cambios[campo]
}

export function cambiarClave(b, { id, clave }) {
  const c = b.clientas.find((x) => x.id === id) ?? fallar('No existe esa cuenta.')
  c.clave = clave
}

export function alternarFavorito(b, { id, prendaId }) {
  const c = b.clientas.find((x) => x.id === id) ?? fallar('Entrá a tu cuenta para guardar favoritos.')
  c.favoritos = c.favoritos.includes(prendaId) ? c.favoritos.filter((f) => f !== prendaId) : [...c.favoritos, prendaId]
}

/* ---------- Configuracion desde la Casa Central ---------- */

export function guardarPromo(b, { quien, promo }) {
  exigirCentral(quien)
  if (!promo.nombre?.trim()) fallar('Ponele un nombre a la promo.')
  if (promo.tipo !== '2x1' && !(promo.valor > 0 && promo.valor <= 90)) fallar('El descuento tiene que estar entre 1 y 90%.')
  if (!promo.canales?.length) fallar('Elegí dónde vale la promo.')
  if (promo.desde && promo.hasta && promo.hasta < promo.desde) fallar('La fecha de fin es anterior a la de inicio.')
  if (promo.codigo && b.promos.some((p) => p.id !== promo.id && p.codigo?.toUpperCase() === promo.codigo.toUpperCase())) fallar('Ya hay un cupón con ese código.')
  if (promo.id) Object.assign(b.promos.find((p) => p.id === promo.id), promo)
  else b.promos.unshift({ ...promo, id: `promo-${siguiente(b, 'promo')}`, usos: 0, activa: true })
}

export function borrarPromo(b, { quien, id }) {
  exigirCentral(quien)
  b.promos = b.promos.filter((p) => p.id !== id)
}

export function guardarEnvio(b, { quien, id, cambios }) {
  exigirCentral(quien)
  const envio = b.envios.find((e) => e.id === id) ?? fallar('No existe ese envío.')
  Object.assign(envio, cambios)
  if (!b.envios.some((e) => e.activo)) fallar('Tiene que quedar al menos una forma de entrega.')
}

export function guardarAjustes(b, { quien, cambios }) {
  exigirCentral(quien)
  Object.assign(b.ajustes, cambios)
}

export function agregarGasto(b, { quien, canal, concepto, monto }) {
  exigirCentral(quien)
  if (!concepto?.trim()) fallar('Escribí de qué es el gasto.')
  if (!(monto > 0)) fallar('Escribí el monto.')
  b.gastos.unshift({ id: siguiente(b, 'gasto'), fecha: ahora(), canal, concepto: concepto.trim(), monto })
}

export function arreglarCuenta(b, { quien, debe, aQuien, monto }) {
  exigirCentral(quien)
  if (!(monto > 0)) fallar('No hay nada para arreglar.')
  b.arreglos.unshift({ id: siguiente(b, 'arreglo'), fecha: ahora(), debe, aQuien, monto })
}
