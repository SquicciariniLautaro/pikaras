// Pruebas del cobro simple (npm run probar).
import assert from 'node:assert/strict'
import * as C from '../src/servicios/cobro.js'
import { aplicar, ErrorDeRegla } from '../src/servicios/reglas.js'

let pasaron = 0
function prueba(nombre, fn) {
  fn()
  pasaron++
  console.log('ok -', nombre)
}

function caja(fondo = 10000) {
  let b = C.cobroVacio()
  const d = {
    get b() { return b },
    get abierta() { return C.jornadaAbierta(b) },
    hacer(regla, datos) {
      const [nueva, r] = aplicar(b, regla, datos)
      b = nueva
      return r
    },
    falla(regla, datos, texto) {
      const antes = JSON.stringify(b)
      assert.throws(() => aplicar(b, regla, datos), (e) => e instanceof ErrorDeRegla && texto.test(e.message))
      assert.equal(JSON.stringify(b), antes)
    },
  }
  if (fondo !== null) d.hacer(C.abrirJornada, { fondo })
  return d
}
const una = (prenda, precio, cantidad = 1) => ({ prenda, precio, cantidad })

prueba('sin caja abierta no se cobra, y no se abre dos veces', () => {
  const d = caja(null)
  d.falla(C.cobrarVenta, { items: [una('Top', 100)], medio: 'efectivo' }, /Abrí la caja/)
  d.falla(C.abrirJornada, { fondo: NaN }, /cambio/)
  d.hacer(C.abrirJornada, { fondo: 0 })
  d.falla(C.abrirJornada, { fondo: 0 }, /ya está abierta/)
})

prueba('efectivo, transferencia y combinado', () => {
  const d = caja()
  d.hacer(C.cobrarVenta, { items: [una('Pantalón azul', 20000)], medio: 'efectivo' })
  d.hacer(C.cobrarVenta, { items: [una('Remera', 8000, 2)], medio: 'transferencia' })
  d.hacer(C.cobrarVenta, { items: [una('  pantalon   AZUL ', 19000), una('Top', 1000)], medio: 'combinado', efectivo: 5000 })
  const r = C.resumenJornada(d.abierta)
  assert.deepEqual([r.total, r.efectivo, r.transferencia, r.enCajon, r.ventas, r.prendas], [56000, 25000, 31000, 35000, 3, 5])
  assert.deepEqual(r.productos.map((p) => [p.prenda, p.cantidad, p.total]), [['Pantalón azul', 2, 39000], ['Remera', 2, 16000], ['Top', 1, 1000]])
  assert.deepEqual(C.renglonesDe(d.abierta).map((x) => x.prenda), ['pantalon AZUL', 'Top', 'Remera', 'Pantalón azul'])
  assert.deepEqual(d.abierta.ventas.map(C.medioDe), ['efectivo', 'transferencia', 'combinado'])
})

prueba('no deja cobrar a medias', () => {
  const d = caja()
  const venta = (items, medio = 'efectivo', efectivo) => ({ items, medio, efectivo })
  d.falla(C.cobrarVenta, venta([una(' ', 100)]), /qué prenda/)
  d.falla(C.cobrarVenta, venta([una('Top', 0)]), /precio de "Top"/)
  d.falla(C.cobrarVenta, venta([una('Top', 100, 0)]), /cantidad/)
  d.falla(C.cobrarVenta, venta([una('Top', 100)], null), /cómo paga/)
  d.falla(C.cobrarVenta, venta([una('Top', 100)], 'combinado', 0), /cuánto paga en efectivo/)
  d.falla(C.cobrarVenta, venta([una('Top', 100)], 'combinado', 100), /menor que el total/)
})

prueba('una venta anulada no suma y sigue a la vista', () => {
  const d = caja()
  const { numero } = d.hacer(C.cobrarVenta, { items: [una('Top', 5000)], medio: 'efectivo' })
  d.hacer(C.anularVenta, { numero })
  d.falla(C.anularVenta, { numero }, /ya estaba anulada/)
  assert.equal(C.resumenJornada(d.abierta).enCajon, 10000)
  assert.equal(C.renglonesDe(d.abierta).length, 1)
})

prueba('cerrar guarda el dia y la numeracion sigue', () => {
  const d = caja()
  const { numero } = d.hacer(C.cobrarVenta, { items: [una('Top', 5000)], medio: 'efectivo' })
  d.hacer(C.cerrarJornada)
  d.falla(C.cerrarJornada, undefined, /ya está cerrada/)
  d.falla(C.anularVenta, { numero }, /caja que está abierta/)
  d.hacer(C.abrirJornada, { fondo: 0 })
  assert.equal(d.hacer(C.cobrarVenta, { items: [una('Top', 1)], medio: 'efectivo' }).numero, 2)
  assert.deepEqual(d.b.jornadas.map((j) => [j.id, j.ventas.length]), [['1', 1], ['2', 1]])
  assert.equal(C.buscarVenta(d.b, 1).total, 5000)
})

prueba('la copia vuelve igual y un archivo ajeno se rechaza', () => {
  const d = caja()
  d.hacer(C.cobrarVenta, { items: [una('Top', 5000)], medio: 'combinado', efectivo: 1000 })
  assert.deepEqual(C.leerCopia(JSON.stringify(d.b)), d.b)
  const rota = structuredClone(d.b)
  rota.jornadas[0].ventas[0].total = 1
  for (const t of ['', '{}', 'null', '[]', 'hola', JSON.stringify(rota)]) assert.throws(() => C.leerCopia(t), ErrorDeRegla)
})

prueba('la planilla se puede sumar y no ejecuta formulas', () => {
  const d = caja()
  d.hacer(C.cobrarVenta, { items: [una('=1+1', 100), una('Top "lurex"; negro', 200)], medio: 'efectivo' })
  const [, primera, segunda] = C.planillaDe(d.abierta).split('\r\n').map((f) => f.split(';').slice(2))
  assert.deepEqual(primera, ['1', '"\'=1+1"', '1', '100', '100', '300', '0'])
  assert.deepEqual(segunda, ['1', '"Top ""lurex""', ' negro"', '1', '200', '200', '""', '""'])
})

console.log(`\n${pasaron} pruebas del cobro pasaron`)
