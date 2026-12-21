// Cuentas de la tienda, sin React ni base, para poder probarlas solas
// (npm run probar).

const FORMATO = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })

export function pesos(monto) {
  return '$ ' + FORMATO.format(Math.round(monto))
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
 */
export function totales({ items, envio, provincia, pago, montoTransferencia = 0, descuento }) {
  const prendas = subtotal(items)
  const { costo: envioCosto } = costoEnvio(envio, provincia, prendas)
  const conDescuento = pago === 'transferencia'
    ? items.reduce((suma, i) => suma + precioTransferencia(i.precio, descuento) * i.cantidad, 0)
    : prendas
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
    envio: envioCosto,
    total,
    partes,
    error,
  }
}

export function siguienteNumero(pedidos) {
  const ultimo = pedidos.reduce((max, p) => Math.max(max, Number(p.numero.replace('PK-', ''))), 1040)
  return 'PK-' + (ultimo + 1)
}

// Le saca la parte "549" o "0" y espacios para mostrar un telefono legible.
export function telefonoWhatsApp(telefono) {
  let limpio = String(telefono).replace(/\D/g, '')
  if (limpio.startsWith('0')) limpio = limpio.slice(1)
  if (limpio.startsWith('549')) return limpio
  if (limpio.startsWith('54')) return '549' + limpio.slice(2)
  // Celular argentino sin codigo de pais: se le saca el 15 despues del area.
  limpio = limpio.replace(/^(\d{3})15/, '$1')
  return '549' + limpio
}
