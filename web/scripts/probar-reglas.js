// Pruebas de las reglas del negocio: permisos, stock, caja, pedidos entre
// locales y tienda online (npm run probar).
import assert from 'node:assert/strict'
import { crearSemilla } from '../src/datos/semilla.js'
import * as R from '../src/servicios/reglas.js'
import * as F from '../src/servicios/finanzas.js'
import { descuentoDe, valePromo } from '../src/servicios/promos.js'

let pasaron = 0
function prueba(nombre, fn) {
  fn()
  pasaron++
  console.log('ok -', nombre)
}

const CENTRAL = { puerta: 'central', nombre: 'Facu' }
const M = { puerta: 'mayorista', nombre: 'Sofía' }
const M1 = { puerta: 'minorista-1', nombre: 'Belén' }
const M2 = { puerta: 'minorista-2', nombre: 'Romina' }
const CLIENTA = { nombre: 'Ana Prueba', telefono: '388 15 555 0199' }

// Pequena libreta para encadenar acciones sobre una misma base.
function demo() {
  let base = crearSemilla()
  return {
    get b() { return base },
    hacer(regla, datos) {
      const [nueva, r] = R.aplicar(base, regla, datos)
      base = nueva
      return r
    },
    falla(regla, datos, texto) {
      const antes = JSON.stringify(base)
      assert.throws(() => R.aplicar(base, regla, datos), (e) => e instanceof R.ErrorDeRegla && texto.test(e.message))
      assert.equal(JSON.stringify(base), antes, 'una regla que falla no cambia nada')
    },
    hay: (u, id, t) => R.existencia(base, u, id, t),
  }
}

// Unidades totales del sistema: lo que esta en los lugares mas lo que va en camino.
function unidades(b) {
  const quietas = Object.values(b.stock).flatMap(Object.values).flatMap(Object.values).reduce((s, e) => s + e.disponible + e.apartado, 0)
  const viajando = b.traslados.filter((t) => t.estado === 'en-camino').flatMap((t) => t.items).reduce((s, i) => s + i.cantidad, 0)
    + b.pedidosLocales.filter((p) => p.estado === 'en-camino').length
  return quietas + viajando
}

prueba('la semilla no tiene stock negativo y siempre es igual', () => {
  const b = crearSemilla(1e12)
  for (const e of Object.values(b.stock).flatMap(Object.values).flatMap(Object.values)) assert.ok(e.disponible >= 0 && e.apartado >= 0)
  assert.deepEqual(b, crearSemilla(1e12))
  assert.ok(JSON.stringify(b).length < 1_000_000, 'entra comoda en el navegador')
})

prueba('la Casa Central no vende ni cobra', () => {
  const d = demo()
  const venta = { localId: 'minorista-1', items: [{ prendaId: 'top-perla', talle: 'Único', cantidad: 1 }], pagos: { efectivo: 24900 } }
  d.falla(R.vender, { ...venta, quien: CENTRAL }, /no vende ni cobra/)
  d.falla(R.abrirCaja, { quien: CENTRAL, localId: 'minorista-2', fondo: 1 }, /no vende ni cobra/)
})
prueba('un local no opera por otro', () => {
  const d = demo()
  d.falla(R.vender, { quien: M2, localId: 'minorista-1', items: [{ prendaId: 'top-perla', talle: 'Único', cantidad: 1 }], pagos: { efectivo: 24900 } }, /otro local/)
  d.falla(R.crearTraslado, { quien: M1, desde: 'deposito', hasta: 'minorista-1', items: [] }, /Casa Central/)
  d.falla(R.guardarPromo, { quien: M1, promo: {} }, /Casa Central/)
})

prueba('vender descuenta stock y entra en la caja de ese local', () => {
  const d = demo()
  const antes = d.hay('minorista-1', 'top-perla', 'Único').disponible
  const otra = R.efectivoEsperado(R.cajaAbierta(d.b, 'mayorista'))
  const caja = R.efectivoEsperado(R.cajaAbierta(d.b, 'minorista-1'))
  d.hacer(R.vender, { quien: M1, localId: 'minorista-1', items: [{ prendaId: 'top-perla', talle: 'Único', cantidad: 2 }], pagos: { efectivo: 30000, transferencia: 19800 } })
  assert.equal(d.hay('minorista-1', 'top-perla', 'Único').disponible, antes - 2)
  assert.equal(R.efectivoEsperado(R.cajaAbierta(d.b, 'minorista-1')), caja + 30000)
  assert.equal(R.efectivoEsperado(R.cajaAbierta(d.b, 'mayorista')), otra)
})
prueba('el mayorista vende a precio mayorista', () => {
  const d = demo()
  d.hacer(R.vender, { quien: M, localId: 'mayorista', items: [{ prendaId: 'top-perla', talle: 'Único', cantidad: 3 }], pagos: { tarjeta: 46200 } })
  assert.equal(d.b.ventas[0].total, 15400 * 3)
})
prueba('no se vende sin caja, sin stock, ni cobrando otro monto', () => {
  const d = demo()
  const items = [{ prendaId: 'top-perla', talle: 'Único', cantidad: 1 }]
  d.falla(R.vender, { quien: M2, localId: 'minorista-2', items, pagos: { efectivo: 24900 } }, /abrí la caja/)
  d.falla(R.vender, { quien: M1, localId: 'minorista-1', items, pagos: { efectivo: 1 } }, /no coincide/)
  d.falla(R.vender, { quien: M1, localId: 'minorista-1', items: [{ ...items[0], cantidad: -1 }], pagos: { efectivo: -24900 } }, /enteros/)
  d.falla(R.vender, { quien: M1, localId: 'minorista-1', items: [{ prendaId: 'vestido-noa', talle: 'M', cantidad: 1 }], pagos: { efectivo: 36900 } }, /ya no queda/)
})

prueba('caja: gasto, cierre y diferencia', () => {
  const d = demo()
  d.hacer(R.abrirCaja, { quien: M2, localId: 'minorista-2', fondo: 10000 })
  d.falla(R.abrirCaja, { quien: M2, localId: 'minorista-2', fondo: 10000 }, /ya está abierta/)
  d.hacer(R.moverCaja, { quien: M2, localId: 'minorista-2', tipo: 'gasto', monto: 3000, motivo: 'Bolsas' })
  assert.equal(d.b.gastos[0].monto, 3000)
  d.falla(R.moverCaja, { quien: M2, localId: 'minorista-2', tipo: 'retiro', monto: 99999, motivo: 'x' }, /No hay tanto/)
  d.hacer(R.cerrarCaja, { quien: M2, localId: 'minorista-2', contado: 6500 })
  assert.equal(d.b.cajas.find((c) => c.localId === 'minorista-2').diferencia, -500)
})

prueba('arqueo: lo hace cualquiera del local o el administrador, y no cierra la caja', () => {
  const d = demo()
  d.hacer(R.abrirCaja, { quien: M2, localId: 'minorista-2', fondo: 10000 })
  // Aunque la pantalla mande otro total, vale lo que suman los billetes.
  const r = d.hacer(R.hacerArqueo, { quien: { ...M2, nombre: 'Tatiana' }, localId: 'minorista-2', contado: 99999, billetes: { 2000: 4, 500: 2, otros: 300 }, nota: ' falta ' })
  assert.equal(r.diferencia, null, 'la empleada no se entera del resultado')
  assert.equal(d.hacer(R.hacerArqueo, { quien: CENTRAL, localId: 'minorista-2', contado: 10000 }).diferencia, 0)
  const caja = R.cajaAbierta(d.b, 'minorista-2')
  assert.deepEqual(caja.arqueos.map((a) => [a.quien, a.contado, a.nota]), [['Tatiana', 9300, 'falta'], ['Facu', 10000, '']])
  assert.equal(caja.arqueos[0].diferencia, -700)
  d.hacer(R.vender, { quien: M2, localId: 'minorista-2', items: [{ prendaId: 'top-perla', talle: 'Único', cantidad: 1 }], pagos: { efectivo: 24900 } })
  d.hacer(R.cerrarCaja, { quien: M2, localId: 'minorista-2', contado: 34900 })
  assert.deepEqual(R.controlesDeCaja(d.b, CENTRAL, 'minorista-2').slice(0, 3).map((c) => c.tipo).sort(), ['arqueo', 'arqueo', 'cierre'])
})

prueba('arqueo: el resultado es solo para administradores', () => {
  const d = demo()
  const sofia = { localId: 'mayorista', nombre: 'Sofía' }
  assert.deepEqual(R.controlesDeCaja(d.b, M, 'mayorista'), [])
  d.falla(R.darAdministrador, { quien: M, ...sofia, tiene: true }, /Casa Central/)
  d.falla(R.darAdministrador, { quien: CENTRAL, localId: 'minorista-1', nombre: 'Sofía', tiene: true }, /no trabaja/)
  d.hacer(R.darAdministrador, { quien: CENTRAL, ...sofia, tiene: true })
  // Aunque pida los de otro local, recibe los del suyo.
  const ve = R.controlesDeCaja(d.b, M, 'minorista-1')
  assert.ok(ve.length > 0 && ve.every((c) => c.localId === 'mayorista'))
  assert.equal(typeof d.hacer(R.hacerArqueo, { quien: M, localId: 'mayorista', contado: 5 }).diferencia, 'number')
  assert.deepEqual(R.controlesDeCaja(d.b, { puerta: 'minorista-1', nombre: 'Sofía' }), [])
  d.hacer(R.darAdministrador, { quien: CENTRAL, ...sofia, tiene: false })
  assert.deepEqual(R.controlesDeCaja(d.b, M), [])
  assert.equal(d.hacer(R.cerrarCaja, { quien: M, localId: 'mayorista', contado: 5 }).diferencia, null)
})

prueba('arqueo: cada caja por separado y sin datos raros', () => {
  const d = demo()
  d.falla(R.hacerArqueo, { quien: M1, localId: 'mayorista', contado: 1 }, /otro local/)
  d.falla(R.hacerArqueo, { quien: CENTRAL, localId: 'minorista-2', contado: 1 }, /cerrada/)
  d.falla(R.hacerArqueo, { quien: M, localId: 'mayorista', contado: NaN }, /Contá/)
  d.falla(R.hacerArqueo, { quien: M, localId: 'mayorista', billetes: { 1000: -2 } }, /billetes/)
  d.falla(R.hacerArqueo, { quien: M, localId: 'mayorista', billetes: { 7000: 1 } }, /billetes/)
  d.falla(R.cerrarCaja, { quien: CENTRAL, localId: 'mayorista', contado: 1 }, /no vende ni cobra/)
  assert.ok(R.controlesDeCaja(d.b, CENTRAL, 'mayorista').every((c) => c.localId === 'mayorista'))
  assert.equal(R.controlesDeCaja(d.b, CENTRAL).length, ['mayorista', 'minorista-1', 'minorista-2'].reduce((s, l) => s + R.controlesDeCaja(d.b, CENTRAL, l).length, 0))
})

prueba('pedido a otro local: vende uno, la prenda sale del otro', () => {
  const d = demo()
  const total = unidades(d.b)
  const antes = d.hay('mayorista', 'vestido-noa', 'M').disponible
  const saldo = F.cuentasEntreLocales(d.b).find((s) => s.debe === 'minorista-1' && s.aQuien === 'mayorista').monto
  const { numero } = d.hacer(R.pedirAOtroLocal, { quien: M1, localId: 'minorista-1', origen: 'mayorista', prendaId: 'vestido-noa', talle: 'M', clienta: CLIENTA, cobro: 'sena', monto: 10000 })
  assert.equal(d.hay('mayorista', 'vestido-noa', 'M').disponible, antes - 1)
  d.falla(R.mandarPedidoLocal, { quien: M1, numero }, /confirmar Pikaras Mayorista/)
  d.falla(R.recibirPedidoLocal, { quien: M1, numero }, /en camino/)
  d.hacer(R.mandarPedidoLocal, { quien: M, numero })
  d.falla(R.cancelarPedidoLocal, { quien: M1, numero }, /recibila primero/)
  assert.equal(unidades(d.b), total)
  d.hacer(R.recibirPedidoLocal, { quien: M1, numero })
  d.hacer(R.entregarPedidoLocal, { quien: M1, numero, medio: 'transferencia' })
  const v = d.b.ventas[0]
  assert.equal(v.canal, 'minorista-1')
  assert.equal(v.items[0].origen, 'mayorista')
  assert.deepEqual(v.pagos, { efectivo: 10000, transferencia: 26900 })
  assert.equal(unidades(d.b), total - 1)
  assert.equal(F.cuentasEntreLocales(d.b).find((s) => s.debe === 'minorista-1' && s.aQuien === 'mayorista').monto, saldo + 22900)
})
prueba('la ultima unidad no se vende dos veces', () => {
  const d = demo()
  const pedido = { quien: M1, localId: 'minorista-1', origen: 'minorista-2', prendaId: 'vestido-noa', talle: 'M', clienta: CLIENTA, cobro: 'nada' }
  d.hacer(R.pedirAOtroLocal, pedido)
  d.falla(R.pedirAOtroLocal, pedido, /ya no queda/)
  d.hacer(R.abrirCaja, { quien: M2, localId: 'minorista-2', fondo: 0 })
  d.falla(R.vender, { quien: M2, localId: 'minorista-2', items: [{ prendaId: 'vestido-noa', talle: 'M', cantidad: 1 }], pagos: { efectivo: 36900 } }, /ya no queda/)
})
prueba('si no la encuentran, se avisa y se pide a otro', () => {
  const d = demo()
  d.hacer(R.noSeEncontro, { quien: M, numero: 'PL-103' })
  assert.equal(d.b.alertas[0].ubicacionId, 'mayorista')
  d.hacer(R.pedirAOtro, { quien: M1, numero: 'PL-103', origen: 'minorista-2' })
  assert.equal(d.b.ventas.find((v) => v.pedidoLocal === 'PL-103').items[0].origen, 'minorista-2')
  d.hacer(R.contar, { quien: CENTRAL, ubicacionId: 'mayorista', prendaId: 'vestido-noa', talle: 'M', real: 2 })
  assert.equal(d.b.alertas.length, 0)
})
prueba('la retira en el otro local solo con el codigo', () => {
  const d = demo()
  const pedido = { quien: M1, localId: 'minorista-1', origen: 'mayorista', prendaId: 'vestido-noa', talle: 'S', clienta: CLIENTA, entrega: 'retira' }
  d.falla(R.pedirAOtroLocal, { ...pedido, cobro: 'nada' }, /quedar paga/)
  const { numero, codigo } = d.hacer(R.pedirAOtroLocal, { ...pedido, cobro: 'todo' })
  d.falla(R.entregarPedidoLocal, { quien: M, numero, codigo: '0' }, /código/)
  d.hacer(R.entregarPedidoLocal, { quien: M, numero, codigo })
  assert.equal(d.b.pedidosLocales[0].estado, 'entregado')
})
prueba('cancelar un pedido devuelve la prenda y la plata', () => {
  const d = demo()
  const total = unidades(d.b)
  const caja = R.efectivoEsperado(R.cajaAbierta(d.b, 'minorista-1'))
  d.hacer(R.cancelarPedidoLocal, { quien: M1, numero: 'PL-103' })
  assert.equal(R.efectivoEsperado(R.cajaAbierta(d.b, 'minorista-1')), caja - 36900)
  assert.equal(unidades(d.b), total)
  assert.ok(d.b.ventas.find((v) => v.pedidoLocal === 'PL-103').anulada)
})

prueba('cambio de talle en otro local, sin diferencia', () => {
  const d = demo()
  d.hacer(R.vender, { quien: M1, localId: 'minorista-1', items: [{ prendaId: 'top-luna', talle: 'S', cantidad: 1 }], pagos: { efectivo: 22900 } })
  const { numero } = d.b.ventas[0]
  d.hacer(R.abrirCaja, { quien: M2, localId: 'minorista-2', fondo: 0 })
  const cambio = { quien: M2, localId: 'minorista-2', numero, indice: 0, nueva: { prendaId: 'top-luna', talle: 'L' }, medio: 'efectivo' }
  assert.equal(d.hacer(R.cambiar, cambio).diferencia, 0)
  d.falla(R.cambiar, cambio, /ya se cambió/)
})
prueba('devolucion con descuento devuelve lo que pago', () => {
  const d = demo()
  d.hacer(R.vender, { quien: M1, localId: 'minorista-1', codigo: 'pikaras15', items: [{ prendaId: 'top-luna', talle: 'S', cantidad: 1 }], pagos: { efectivo: 19465 } })
  const r = d.hacer(R.cambiar, { quien: M1, localId: 'minorista-1', numero: d.b.ventas[0].numero, indice: 0, nueva: null, medio: 'efectivo' })
  assert.equal(r.diferencia, -19465)
})

prueba('traslado con faltante', () => {
  const d = demo()
  const { numero } = d.hacer(R.crearTraslado, { quien: CENTRAL, desde: 'deposito', hasta: 'minorista-1', items: [{ prendaId: 'top-perla', talle: 'Único', cantidad: 5 }] })
  d.falla(R.enviarTraslado, { quien: M1, numero }, /confirmar Depósito/)
  d.hacer(R.enviarTraslado, { quien: CENTRAL, numero })
  const antes = d.hay('minorista-1', 'top-perla', 'Único').disponible
  assert.equal(d.hacer(R.recibirTraslado, { quien: M1, numero, recibidas: [4] }).faltan, 1)
  assert.equal(d.hay('minorista-1', 'top-perla', 'Único').disponible, antes + 4)
})
prueba('ingreso de mercaderia promedia el costo', () => {
  const d = demo()
  const p = () => d.b.prendas.find((x) => x.id === 'vestido-zebra')
  const habia = F.unidadesEn(d.b, 'vestido-zebra')
  const viejo = p().costo
  d.hacer(R.ingresarMercaderia, { quien: CENTRAL, ubicacionId: 'deposito', prendaId: 'vestido-zebra', cantidades: { S: 10 }, costo: 20000 })
  assert.equal(p().costo, Math.round((viejo * habia + 200000) / (habia + 10)))
})

const compra = {
  canal: 'online', cliente: { ...CLIENTA, dni: '40555000' }, pago: 'mercadopago', codigo: '',
  entrega: { envioId: 'andreani-domicilio', provincia: 'jujuy', localidad: 'Tilcara', direccion: 'X 1', codigoPostal: '4624' },
  items: [{ prendaId: 'vestido-rubi', talle: 'S', cantidad: 2 }],
}
prueba('la tienda online saca del deposito y llega a la central', () => {
  const d = demo()
  const { numero } = d.hacer(R.crearPedidoOnline, compra)
  assert.equal(d.b.pedidos[0].visto, false)
  assert.deepEqual(d.hay('deposito', 'vestido-rubi', 'S'), { disponible: 0, apartado: 2 })
  d.falla(R.crearPedidoOnline, { ...compra, items: [{ ...compra.items[0], cantidad: 1 }] }, /Se agotó/)
  d.falla(R.avanzarPedido, { quien: M1, numero, estado: 'preparado' }, /Casa Central/)
  d.falla(R.avanzarPedido, { quien: CENTRAL, numero, estado: 'entregado' }, /no puede pasar/)
  d.hacer(R.avanzarPedido, { quien: CENTRAL, numero, estado: 'preparado' })
  assert.deepEqual(d.hay('deposito', 'vestido-rubi', 'S'), { disponible: 0, apartado: 0 })
  d.hacer(R.cancelarPedido, { quien: CENTRAL, numero })
  assert.equal(d.hay('deposito', 'vestido-rubi', 'S').disponible, 2)
})
prueba('el precio que manda el navegador no cuenta', () => {
  const d = demo()
  d.hacer(R.crearPedidoOnline, { ...compra, items: [{ ...compra.items[0], precio: 1 }], cuentas: { total: 1 } })
  assert.equal(d.b.pedidos[0].cuentas.total, 44900 * 2 + 6900)
})
prueba('comprar en el catalogo de un local: separa ese local', () => {
  const d = demo()
  d.falla(R.avanzarPedido, { quien: CENTRAL, numero: 'PK-1043', estado: 'preparado' }, /Falta que Minorista 1/)
  d.hacer(R.separarPedido, { quien: M1, numero: 'PK-1043' })
  d.hacer(R.avanzarPedido, { quien: CENTRAL, numero: 'PK-1043', estado: 'preparado' })
  d.falla(R.avanzarPedido, { quien: M2, numero: 'PK-1043', estado: 'entregado' }, /Casa Central/)
  d.hacer(R.avanzarPedido, { quien: M1, numero: 'PK-1043', estado: 'entregado' })
})
prueba('catalogo mayorista: compra minima y precio mayorista', () => {
  const d = demo()
  const m = { ...compra, canal: 'mayorista', items: [{ prendaId: 'top-perla', talle: 'Único', cantidad: 3 }] }
  d.falla(R.crearPedidoOnline, m, /compra mínima/)
  d.hacer(R.crearPedidoOnline, { ...m, items: [{ ...m.items[0], cantidad: 14 }] })
  assert.equal(d.b.pedidos[0].items[0].precio, 15400)
  assert.deepEqual(d.b.pedidos[0].items[0].origenes, [{ ubicacionId: 'deposito', cantidad: 12 }, { ubicacionId: 'mayorista', cantidad: 2 }])
})
prueba('arrepentimiento pide numero y WhatsApp que coincidan', () => {
  const d = demo()
  d.falla(R.pedirArrepentimiento, { numero: 'PK-1040', telefono: '388 15 555 9999' }, /No encontramos/)
  assert.match(d.hacer(R.pedirArrepentimiento, { numero: 'pk-1040', telefono: '388155550102' }).codigo, /^AR-/)
})

prueba('promos: 2x1, segunda unidad, cupon y fechas', () => {
  const todo = { alcance: { tipo: 'todo' } }
  const items = [{ prenda: {}, precio: 100, cantidad: 2 }, { prenda: {}, precio: 60, cantidad: 1 }]
  assert.equal(descuentoDe({ tipo: '2x1', ...todo }, items), 100)
  assert.equal(descuentoDe({ tipo: 'segunda', valor: 50, ...todo }, items), 50)
  assert.equal(descuentoDe({ tipo: 'porcentaje', valor: 10, ...todo }, items), 26)
  const cupon = { activa: true, canales: ['online'], codigo: 'HOLA', hasta: '2027-01-10' }
  const ahora = new Date('2027-01-10T20:00:00')
  assert.equal(valePromo(cupon, { canal: 'online', codigo: 'hola', ahora }), true)
  assert.equal(valePromo(cupon, { canal: 'online', codigo: '', ahora }), false)
  assert.equal(valePromo(cupon, { canal: 'mayorista', codigo: 'HOLA', ahora }), false)
  assert.equal(valePromo(cupon, { canal: 'online', codigo: 'HOLA', ahora: new Date('2027-01-11T01:00:00') }), false)
})

prueba('una clienta no puede cambiar mas que sus datos', () => {
  const d = demo()
  const { id } = d.hacer(R.registrarClienta, { nombre: 'Ana Prueba', email: 'Ana@Correo.com', telefono: CLIENTA.telefono, clave: {} })
  d.falla(R.registrarClienta, { nombre: 'Ana Prueba', email: 'ana@correo.com ', telefono: CLIENTA.telefono, clave: {} }, /Ya hay una cuenta/)
  d.hacer(R.actualizarClienta, { id, cambios: { nombre: 'Ana P', rol: 'central', id: 'c-1' } })
  const c = d.b.clientas.find((x) => x.id === id)
  assert.equal(c.nombre, 'Ana P')
  assert.equal(c.rol, undefined)
})

prueba('finanzas: el total es la suma de los canales y de los dias', () => {
  const { b } = demo()
  const r = F.resumen(b, F.haceDias(30))
  assert.equal(r.total.vendido, r.porCanal.reduce((s, c) => s + c.vendido, 0))
  assert.equal(r.total.vendido, F.porDia(b, 30).reduce((s, x) => s + x.total, 0))
  assert.equal(r.total.vendido, Object.values(r.medios).reduce((s, n) => s + n, 0))
  assert.deepEqual(F.sinVender(b, 30).map((x) => x.prenda.id).sort(), ['top-noche', 'vestido-brisa'])
})
prueba('arreglar la cuenta entre locales la deja en cero', () => {
  const d = demo()
  for (const s of F.cuentasEntreLocales(d.b)) d.hacer(R.arreglarCuenta, { quien: CENTRAL, ...s })
  assert.equal(F.cuentasEntreLocales(d.b).length, 0)
})

console.log(`\n${pasaron} pruebas de reglas pasaron`)
