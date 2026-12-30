// Cuentas de la tienda, sin React ni base, para poder probarlas solas
// (npm run probar).

const FORMATO = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })

// Con espacio duro, para que el signo no quede solo al final de un renglon.
export function pesos(monto) {
  const redondo = Math.round(monto)
  return `${redondo < 0 ? '−' : ''}$\u00a0${FORMATO.format(Math.abs(redondo))}`
}

// Monto corto para tarjetas y ejes: $ 1,2 M, $ 340 mil.
export function pesosCorto(monto) {
  const m = Math.abs(monto)
  const signo = monto < 0 ? '−' : ''
  if (m >= 1e6) return `${signo}$\u00a0${(m / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 })} M`
  if (m >= 1e4) return `${signo}$\u00a0${Math.round(m / 1e3)} mil`
  return pesos(monto)
}

export function stockTotal(prenda) {
  return Object.values(prenda.stock).reduce((suma, n) => suma + n, 0)
}

export function subtotal(items) {
  return items.reduce((suma, item) => suma + item.precio * item.cantidad, 0)
}

export function cantidadPrendas(items) {
  return items.reduce((suma, item) => suma + item.cantidad, 0)
}

// Precio pagando todo por transferencia, redondeado a $100 para abajo.
export function precioTransferencia(precio, descuento) {
  return Math.floor((precio * (1 - descuento)) / 100) * 100
}

export function cuota(precio, cuotas) {
  return Math.ceil(precio / cuotas)
}

// Lo que cuesta un envio para una provincia y un subtotal.
export function costoEnvio(envio, provincia, montoPrendas) {
  if (!envio) return { costo: 0, gratis: false, pagaAlRetirar: false }
  if (envio.pagaAlRetirar) return { costo: 0, gratis: false, pagaAlRetirar: true }
  const tarifa = envio.precios[provincia] ?? envio.precios.otra
  const gratis = tarifa > 0 && envio.gratisDesde != null && montoPrendas >= envio.gratisDesde
  return { costo: gratis ? 0 : tarifa, gratis, pagaAlRetirar: false, tarifa }
}

/**
 * Total del pedido segun la forma de pago.
 * - mercadopago: precio de lista.
 * - transferencia: descuento sobre las prendas (no sobre el envio).
 * - combinado: precio de lista; la clienta elige cuanto transfiere y el resto
 *   va por Mercado Pago.
 * promoDescuento es lo que baja la mejor promo. No se suma al descuento por
 * transferencia: queda el mayor de los dos.
 */
export function totales({ items, envio, provincia, pago, montoTransferencia = 0, descuento, promoDescuento = 0 }) {
  const prendas = subtotal(items)
  const { costo: envioCosto } = costoEnvio(envio, provincia, prendas)
  const porTransferencia = pago === 'transferencia'
    ? prendas - items.reduce((suma, i) => suma + precioTransferencia(i.precio, descuento) * i.cantidad, 0)
    : 0
  const gana = promoDescuento > porTransferencia ? 'promo' : porTransferencia > 0 ? 'transferencia' : null
  const conDescuento = prendas - Math.max(promoDescuento, porTransferencia)
  const total = conDescuento + envioCosto

  let partes = { mercadoPago: 0, transferencia: 0 }
  let error = null
  if (pago === 'mercadopago') partes = { mercadoPago: total, transferencia: 0 }
  if (pago === 'transferencia') partes = { mercadoPago: 0, transferencia: total }
  if (pago === 'combinado') {
    const transfiere = Math.round(Number(montoTransferencia) || 0)
    if (transfiere <= 0) error = 'Escribí cuánto vas a pagar por transferencia.'
    else if (transfiere >= total) error = 'Si pagás todo por transferencia, elegí "Transferencia" y tenés el descuento.'
    partes = { mercadoPago: Math.max(total - transfiere, 0), transferencia: Math.min(transfiere, total) }
  }

  return {
    prendas,
    descuento: prendas - conDescuento,
    motivoDescuento: gana,
    envio: envioCosto,
    total,
    partes,
    error,
  }
}

// Deja un telefono argentino como lo pide wa.me (549 + area + numero).
export function telefonoWhatsApp(telefono) {
  let limpio = String(telefono).replace(/\D/g, '')
  if (limpio.startsWith('0')) limpio = limpio.slice(1)
  if (limpio.startsWith('549')) return limpio
  if (limpio.startsWith('54')) return '549' + limpio.slice(2)
  // Celular argentino sin codigo de pais: se le saca el 15 despues del area.
  limpio = limpio.replace(/^(\d{3})15/, '$1')
  return '549' + limpio
}
