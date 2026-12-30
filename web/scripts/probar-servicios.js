// Pruebas de las cuentas de la tienda (npm run probar)
import assert from 'node:assert/strict'
import { costoEnvio, pesos, precioTransferencia, telefonoWhatsApp, totales } from '../src/servicios/precios.js'
import { ENVIOS } from '../src/datos/envios.js'

let pasaron = 0
function prueba(nombre, fn) {
  fn()
  pasaron++
  console.log('ok -', nombre)
}

const andreani = ENVIOS.find((e) => e.id === 'andreani-domicilio')
const retiro = ENVIOS.find((e) => e.id === 'retiro')
const viaCargo = ENVIOS.find((e) => e.id === 'via-cargo')
const items = [{ precio: 42900, cantidad: 1 }, { precio: 24900, cantidad: 2 }]

prueba('formato de pesos', () => {
  assert.equal(pesos(42900), '$\u00a042.900')
  assert.equal(pesos(-500), '−$\u00a0500')
})
prueba('precio con 10 % por transferencia', () => assert.equal(precioTransferencia(42900, 0.1), 38600))
prueba('envio por zona', () => {
  assert.equal(costoEnvio(andreani, 'jujuy', 50000).costo, 6900)
  assert.equal(costoEnvio(andreani, 'otra', 50000).costo, 11900)
  assert.equal(costoEnvio(retiro, 'jujuy', 50000).costo, 0)
})
prueba('envio gratis desde el minimo', () => {
  const r = costoEnvio(andreani, 'salta', 150000)
  assert.equal(r.costo, 0)
  assert.equal(r.gratis, true)
})
prueba('via cargo se paga al retirar', () => assert.equal(costoEnvio(viaCargo, 'jujuy', 1).pagaAlRetirar, true))
prueba('total con Mercado Pago', () => {
  const t = totales({ items, envio: andreani, provincia: 'jujuy', pago: 'mercadopago', descuento: 0.1 })
  assert.equal(t.total, 92700 + 6900)
  assert.equal(t.partes.mercadoPago, t.total)
})
prueba('total con transferencia: descuento solo en prendas', () => {
  const t = totales({ items, envio: andreani, provincia: 'jujuy', pago: 'transferencia', descuento: 0.1 })
  assert.equal(t.total, 38600 + 22400 * 2 + 6900)
  assert.equal(t.descuento, 92700 - (38600 + 44800))
})
prueba('pago combinado reparte el total', () => {
  const t = totales({ items, envio: retiro, provincia: 'jujuy', pago: 'combinado', montoTransferencia: 50000, descuento: 0.1 })
  assert.equal(t.error, null)
  assert.equal(t.partes.transferencia, 50000)
  assert.equal(t.partes.mercadoPago, 42700)
})
prueba('pago combinado sin monto da error', () => {
  const t = totales({ items, envio: retiro, provincia: 'jujuy', pago: 'combinado', montoTransferencia: 0, descuento: 0.1 })
  assert.ok(t.error)
})
prueba('promo y transferencia no se suman: queda la mejor', () => {
  const base = { items, envio: retiro, provincia: 'jujuy', descuento: 0.1 }
  assert.equal(totales({ ...base, pago: 'transferencia', promoDescuento: 20000 }).total, 72700)
  assert.equal(totales({ ...base, pago: 'transferencia', promoDescuento: 100 }).motivoDescuento, 'transferencia')
  assert.equal(totales({ ...base, pago: 'mercadopago', promoDescuento: 100 }).total, 92600)
})
prueba('telefono para WhatsApp', () => {
  assert.equal(telefonoWhatsApp('388 15 4378953'), '5493884378953')
  assert.equal(telefonoWhatsApp('0388-154378953'), '5493884378953')
  assert.equal(telefonoWhatsApp('+54 9 388 437-8953'), '5493884378953')
})

console.log(`\n${pasaron} pruebas pasaron`)
