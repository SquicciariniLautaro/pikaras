// Con que arranca la demo: stock repartido, un mes de ventas, cajas, pedidos y
// clientas. TODO es inventado, salvo las fotos. Se arma una sola vez por navegador,
// con fechas contadas desde ese dia.
import { ENVIOS } from './envios.js'
import { LOCALES } from './locales.js'
import { PRENDAS_INICIALES } from './prendas.js'

const HORA = 3600 * 1000

// Azar siempre igual: la demo muestra los mismos numeros en todos los telefonos.
function azarFijo(semilla) {
  let a = semilla
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Unidades por talle en cada lugar: [deposito, mayorista, minorista 1, minorista 2].
const STOCK = {
  'vestido-valentina': { S: [4, 6, 1, 0], M: [6, 8, 2, 1], L: [3, 5, 0, 2] },
  'top-perla': { Único: [12, 15, 4, 3] },
  'vestido-noa': { XS: [2, 4, 1, 0], S: [5, 6, 2, 1], M: [4, 3, 0, 1], L: [2, 3, 1, 0] },
  'vestido-brisa': { S: [3, 5, 1, 1], M: [3, 6, 0, 2], L: [0, 2, 1, 0] },
  'top-flecos': { S: [5, 8, 2, 2], M: [6, 9, 3, 1] },
  'conjunto-kira': { S: [4, 5, 1, 2], M: [3, 6, 2, 0] },
  'blusa-estrella': { Único: [8, 10, 3, 2] },
  'top-luna': { S: [4, 6, 2, 1], M: [5, 7, 0, 3], L: [2, 4, 1, 1] },
  'vestido-rubi': { S: [2, 3, 1, 0], M: [2, 4, 0, 1] },
  'top-noche': { Único: [9, 12, 5, 4] },
  'vestido-canela': { S: [3, 4, 1, 1], M: [4, 5, 2, 0], L: [2, 3, 0, 1] },
  'vestido-zebra': { S: [0, 2, 0, 0], M: [1, 3, 1, 0] },
}
const LUGARES = ['deposito', 'mayorista', 'minorista-1', 'minorista-2']

// Estas dos no se vendieron en el mes: sirven para mostrar "plata parada".
const SIN_VENTAS = ['vestido-brisa', 'top-noche']

const CLIENTAS = [
  ['Micaela Vilte', 'La Quiaca'], ['Agustina Mamaní', 'San Ramón de la Nueva Orán'], ['Rocío Tolaba', 'Perico'],
  ['Lucía Cruz', 'San Pedro de Jujuy'], ['Camila Flores', 'Tilcara'], ['Julieta Aramayo', 'El Carmen'],
  ['Daniela Quispe', 'Humahuaca'], ['Florencia Ríos', 'San Salvador de Jujuy'], ['Milagros Farfán', 'Palpalá'], ['Antonella Vega', 'Perico'],
  ['Candela Choque', 'Abra Pampa'], ['Valentina Ortiz', 'Libertador General San Martín'], ['Sol Gutiérrez', 'Monterrico'], ['Brenda Cari', 'Tilcara'],
  ['Martina Apaza', 'San Pedro de Jujuy'], ['Abril Sánchez', 'Perico'], ['Guadalupe Zerpa', 'Fraile Pintado'], ['Pilar Condorí', 'La Quiaca'],
  ['Morena Burgos', 'El Carmen'], ['Carolina Salas', 'San Salvador de Jujuy'], ['Luciana Tejerina', 'Palpalá'], ['Ailén Cruz', 'Humahuaca'],
  ['Victoria Paredes', 'San Antonio'], ['Yésica Ramos', 'Perico'],
]

const telefonoDe = (i) => `388 15 555 01${String(i + 1).padStart(2, '0')}`
const dniDe = (i) => `405550${String(i + 1).padStart(2, '0')}`

export function crearSemilla(ahora = Date.now()) {
  const azar = azarFijo(2027)
  const elegir = (lista) => lista[Math.floor(azar() * lista.length)]
  const hace = (horas) => new Date(ahora - horas * HORA).toISOString()
  const prendas = structuredClone(PRENDAS_INICIALES)
  const prenda = (id) => prendas.find((p) => p.id === id)

  const stock = Object.fromEntries(LUGARES.map((u) => [u, {}]))
  for (const [id, talles] of Object.entries(STOCK)) {
    for (const [talle, unidades] of Object.entries(talles)) {
      unidades.forEach((n, i) => {
        stock[LUGARES[i]][id] ??= {}
        stock[LUGARES[i]][id][talle] = { disponible: n, apartado: 0 }
      })
    }
  }
  const apartar = (u, id, talle, n = 1) => {
    stock[u][id][talle].disponible -= n
    stock[u][id][talle].apartado += n
  }

  /* Un mes de ventas en los locales. */
  let numeroVenta = 1000
  const ventas = []
  const vendibles = prendas.filter((p) => !SIN_VENTAS.includes(p.id))
  const hoy = new Date(ahora)
  function venta(localId, fecha, vendio) {
    const mayorista = localId === 'mayorista'
    const items = Array.from({ length: azar() < 0.3 ? 2 : 1 }, () => {
      const p = elegir(vendibles)
      return {
        prendaId: p.id, talle: elegir(p.talles), cantidad: mayorista ? 2 + Math.floor(azar() * 4) : 1,
        precio: mayorista ? p.precioMayorista : p.precio, costo: p.costo, mayorista: p.precioMayorista, origen: localId,
      }
    })
    const total = items.reduce((s, i) => s + i.precio * i.cantidad, 0)
    const medio = elegir(['efectivo', 'efectivo', 'transferencia', 'mercadopago', 'tarjeta'])
    return { numero: `V-${++numeroVenta}`, tipo: 'venta', fecha, canal: localId, vendio, clienta: '', items, bruto: total, descuento: 0, promo: null, total, pagos: { [medio]: total } }
  }
  for (let d = 34; d >= 1; d--) {
    const dia = new Date(hoy)
    dia.setDate(dia.getDate() - d)
    const finde = [5, 6].includes(dia.getDay())
    if (dia.getDay() === 0) continue
    for (const l of LOCALES) {
      const base = l.id === 'mayorista' ? 2 : l.id === 'minorista-1' ? 3 : 2
      const cuantas = base + Math.floor(azar() * 3) + (finde ? 2 : 0)
      for (let k = 0; k < cuantas; k++) {
        const f = new Date(dia)
        f.setHours(10 + Math.floor(azar() * 10), Math.floor(azar() * 60), 0, 0)
        ventas.push(venta(l.id, f.toISOString(), elegir(l.equipo)))
      }
    }
  }
  ventas.sort((a, z) => new Date(a.fecha) - new Date(z.fecha))

  /* Cajas: los ultimos dias cerradas; hoy, dos abiertas y Minorista 2 sin abrir. */
  const cajas = []
  let numeroCaja = 0
  for (let d = 6; d >= 1; d--) {
    for (const l of LOCALES) {
      const dia = new Date(hoy)
      dia.setDate(dia.getDate() - d)
      const suyas = ventas.filter((v) => v.canal === l.id && new Date(v.fecha).toDateString() === dia.toDateString())
      if (!suyas.length) continue
      const cobros = suyas.flatMap((v) => Object.entries(v.pagos).map(([medio, monto]) => ({ medio, monto, concepto: `Venta ${v.numero}`, ref: v.numero, fecha: v.fecha })))
      const esperado = 20000 + cobros.filter((c) => c.medio === 'efectivo').reduce((s, c) => s + c.monto, 0)
      cajas.unshift({
        id: ++numeroCaja, localId: l.id, apertura: new Date(dia.setHours(9, 30, 0, 0)).toISOString(), abrio: l.equipo[0], fondo: 20000,
        cobros, movimientos: [], arqueos: [], cierre: new Date(dia.setHours(21, 35, 0, 0)).toISOString(), cerro: l.equipo[0], contado: esperado, esperado, diferencia: 0, billetes: null, nota: '',
      })
    }
  }
  // Un faltante y un sobrante, para que se vea como los muestra la Casa Central.
  const descuadrar = (localId, diferencia) => {
    const caja = cajas.find((c) => c.localId === localId)
    Object.assign(caja, { diferencia, contado: caja.esperado + diferencia })
  }
  descuadrar('minorista-2', -3500)
  descuadrar('mayorista', 1000)
  // Arqueos de ejemplo: los hace cualquiera del local, a media tarde o al cambiar de turno.
  let numeroArqueo = 0
  const arquear = (caja, fecha, quien, diferencia = 0, nota = '') => {
    const antes = caja.cobros.filter((c) => c.medio === 'efectivo' && new Date(c.fecha) <= new Date(fecha))
    const esperado = caja.fondo + antes.reduce((s, c) => s + c.monto, 0)
    caja.arqueos.push({ id: ++numeroArqueo, fecha, quien, contado: esperado + diferencia, billetes: null, esperado, diferencia, nota })
  }
  for (const caja of [...cajas].reverse()) {
    const local = LOCALES.find((l) => l.id === caja.localId)
    arquear(caja, new Date(new Date(caja.apertura).setHours(16, 5, 0, 0)).toISOString(), local.equipo[caja.id % 2])
  }
  const deHoy = { mayorista: 3, 'minorista-1': 4 }
  for (const [localId, cuantas] of Object.entries(deHoy)) {
    const l = LOCALES.find((x) => x.id === localId)
    const cobros = []
    for (let k = cuantas; k >= 1; k--) {
      const v = venta(localId, hace(k * 0.6), elegir(l.equipo))
      if (k % 2) v.pagos = { efectivo: v.total } // que haya efectivo para contar
      ventas.push(v)
      for (const [medio, monto] of Object.entries(v.pagos)) cobros.push({ medio, monto, concepto: `Venta ${v.numero}`, ref: v.numero, fecha: v.fecha })
    }
    const caja = { id: ++numeroCaja, localId, apertura: hace(cuantas * 0.6 + 0.4), abrio: l.equipo[0], fondo: 20000, cobros, movimientos: [], arqueos: [], cierre: null }
    arquear(caja, hace(0.55), l.equipo[1], localId === 'mayorista' ? -2000 : 0, localId === 'mayorista' ? 'Creo que di mal un vuelto' : '')
    cajas.unshift(caja)
  }

  /* Pedidos entre locales. */
  const pedidosLocales = []
  function pedidoLocal(datos) {
    const p = prenda(datos.prendaId)
    const pedido = {
      precio: p.precio, total: p.precio, promo: null, entrega: 'traer', codigo: String(((Number(datos.numero.slice(3)) * 7919) % 9000) + 1000), ...datos,
    }
    pedido.pagos = pedido.pagado ? { efectivo: pedido.pagado } : {}
    if (pedido.pagado === pedido.total) {
      const v = {
        numero: `V-${++numeroVenta}`, tipo: 'venta', fecha: pedido.fecha, canal: pedido.local, vendio: pedido.historial[0].quien, clienta: pedido.clienta.nombre,
        items: [{ prendaId: p.id, talle: pedido.talle, cantidad: 1, precio: p.precio, costo: p.costo, mayorista: p.precioMayorista, origen: pedido.origen }],
        bruto: p.precio, descuento: 0, promo: null, total: p.precio, pagos: pedido.pagos, pedidoLocal: pedido.numero,
      }
      ventas.push(v)
      pedido.venta = v.numero
    }
    const caja = cajas.find((c) => c.localId === pedido.local && !c.cierre)
    if (pedido.pagado && caja && pedido.enCaja) caja.cobros.push({ medio: 'efectivo', monto: pedido.pagado, concepto: `Venta pedido ${pedido.numero}`, ref: pedido.numero, fecha: pedido.fecha })
    delete pedido.enCaja
    pedidosLocales.unshift(pedido)
  }
  const paso = (estado, horas, quien, lugar) => ({ estado, fecha: hace(horas), quien, lugar })
  pedidoLocal({
    numero: 'PL-101', fecha: hace(75), local: 'minorista-2', origen: 'mayorista', prendaId: 'conjunto-kira', talle: 'M', clienta: { nombre: 'Lucía Cruz', telefono: '388 15 555 0104' },
    pagado: prenda('conjunto-kira').precio, estado: 'entregado',
    historial: [paso('pedido', 75, 'Tatiana', 'minorista-2'), paso('en-camino', 74, 'Sofía', 'mayorista'), paso('recibido', 72, 'Tatiana', 'minorista-2'), paso('entregado', 50, 'Tatiana', 'minorista-2')],
  })
  pedidoLocal({
    numero: 'PL-102', fecha: hace(5), local: 'minorista-1', origen: 'minorista-2', prendaId: 'top-luna', talle: 'M', clienta: { nombre: 'Camila Flores', telefono: '388 15 555 0105' },
    pagado: 10000, estado: 'en-camino',
    historial: [paso('pedido', 5, 'Yamila', 'minorista-1'), paso('en-camino', 4, 'Romina (encargada)', 'minorista-2')],
  })
  stock['minorista-2']['top-luna'].M.disponible -= 1
  pedidoLocal({
    numero: 'PL-103', fecha: hace(0.5), local: 'minorista-1', origen: 'mayorista', prendaId: 'vestido-noa', talle: 'M', clienta: { nombre: 'Julieta Aramayo', telefono: '388 15 555 0106' },
    pagado: prenda('vestido-noa').precio, enCaja: true, estado: 'pedido', historial: [paso('pedido', 0.5, 'Belén (encargada)', 'minorista-1')],
  })
  apartar('mayorista', 'vestido-noa', 'M')
  ventas.sort((a, z) => new Date(z.fecha) - new Date(a.fecha))

  /* Traslados. */
  const traslados = [
    {
      numero: 'TR-12', fecha: hace(20), desde: 'deposito', hasta: 'minorista-2', estado: 'en-camino',
      items: [{ prendaId: 'vestido-valentina', talle: 'S', cantidad: 2 }, { prendaId: 'conjunto-kira', talle: 'M', cantidad: 2 }],
      historial: [{ estado: 'a-enviar', fecha: hace(20), quien: 'Facu' }, { estado: 'en-camino', fecha: hace(3), quien: 'Facu' }],
    },
    {
      numero: 'TR-11', fecha: hace(100), desde: 'mayorista', hasta: 'minorista-1', estado: 'recibido', faltan: 1,
      items: [{ prendaId: 'top-perla', talle: 'Único', cantidad: 6, recibidas: 5 }],
      historial: [{ estado: 'a-enviar', fecha: hace(100), quien: 'Facu' }, { estado: 'en-camino', fecha: hace(98), quien: 'Sofía' }, { estado: 'recibido', fecha: hace(96), quien: 'Yamila' }],
    },
  ]

  /* Pedidos de la tienda online. */
  function pedidoOnline({ numero, horas, clienta, items, entrega, pago, transfiere = 0, envio = 0, estado, seguimiento = '', canal = 'online', visto = true, pasos }) {
    const [nombre, localidad] = CLIENTAS[clienta]
    const renglones = items.map(([id, talle, origen = 'deposito']) => {
      const p = prenda(id)
      if (['pendiente', 'pagado'].includes(estado)) apartar(origen, id, talle)
      return { prendaId: id, talle, cantidad: 1, precio: p.precio, costo: p.costo, mayorista: p.precioMayorista, nombre: p.nombre, foto: p.foto, color: p.color.nombre, origenes: [{ ubicacionId: origen, cantidad: 1 }] }
    })
    const bruto = renglones.reduce((s, i) => s + i.precio, 0)
    const descuento = pago === 'transferencia' ? Math.round(bruto * 0.1) : 0
    const total = bruto - descuento + envio
    const partes = pago === 'mercadopago' ? { mercadoPago: total, transferencia: 0 } : pago === 'transferencia' ? { mercadoPago: 0, transferencia: total } : { mercadoPago: total - transfiere, transferencia: transfiere }
    return {
      numero, fecha: hace(horas), canal, clientaId: `c-${clienta + 1}`,
      cliente: { nombre, telefono: telefonoDe(clienta), dni: dniDe(clienta), email: '' },
      entrega: { provincia: 'jujuy', localidad, direccion: '', codigoPostal: '', notas: '', ...entrega },
      pago: { forma: pago }, cuentas: { prendas: bruto, descuento, motivoDescuento: descuento ? 'transferencia' : null, promo: null, envio, total, partes, error: null },
      items: renglones, estado, seguimiento, separado: [], visto,
      historial: pasos.map(([e, h]) => ({ estado: e, fecha: hace(h) })),
    }
  }
  const pedidos = [
    pedidoOnline({ numero: 'PK-1043', horas: 0.7, clienta: 3, items: [['top-flecos', 'M'], ['vestido-canela', 'S', 'minorista-1']], canal: 'minorista-1', entrega: { envioId: 'retiro', localRetiro: 'minorista-1' }, pago: 'mercadopago', estado: 'pagado', visto: false, pasos: [['pagado', 0.7]] }),
    pedidoOnline({ numero: 'PK-1042', horas: 2, clienta: 4, items: [['blusa-estrella', 'Único']], entrega: { envioId: 'via-cargo', direccion: 'Terminal de Tilcara', codigoPostal: '4624' }, pago: 'transferencia', estado: 'pendiente', visto: false, pasos: [['pendiente', 2]] }),
    pedidoOnline({ numero: 'PK-1041', horas: 6, clienta: 0, items: [['vestido-canela', 'M'], ['blusa-estrella', 'Único']], entrega: { envioId: 'andreani-domicilio', direccion: 'Av. España 845', codigoPostal: '4650', notas: 'Timbre 2' }, pago: 'combinado', transfiere: 50000, envio: 6900, estado: 'pagado', pasos: [['pendiente', 6], ['pagado', 5]] }),
    pedidoOnline({ numero: 'PK-1040', horas: 50, clienta: 1, items: [['vestido-zebra', 'M']], entrega: { provincia: 'salta', envioId: 'andreani-sucursal', direccion: 'Sucursal Andreani Orán', codigoPostal: '4530' }, pago: 'transferencia', envio: 5900, estado: 'despachado', seguimiento: '360002417853210', pasos: [['pendiente', 50], ['pagado', 48], ['preparado', 30], ['despachado', 26]] }),
    pedidoOnline({ numero: 'PK-1039', horas: 120, clienta: 2, items: [['top-perla', 'Único'], ['top-luna', 'S']], entrega: { envioId: 'retiro', localRetiro: 'minorista-2' }, pago: 'mercadopago', estado: 'entregado', pasos: [['pagado', 120], ['preparado', 110], ['entregado', 90]] }),
  ]
  // Los anteriores, ya terminados.
  for (let k = 1; k <= 22; k++) {
    const horas = 120 + k * 26
    const cancelado = k % 9 === 4
    const p = elegir(vendibles)
    const enLocal = k % 3 === 0
    pedidos.push(pedidoOnline({
      numero: `PK-${1039 - k}`, horas, clienta: (k * 5) % CLIENTAS.length, items: [[p.id, p.talles[0]]],
      entrega: enLocal ? { envioId: 'retiro', localRetiro: LOCALES[k % LOCALES.length].id } : { envioId: 'via-cargo', direccion: 'Terminal de ómnibus', codigoPostal: '4600' },
      pago: k % 2 ? 'transferencia' : 'mercadopago', estado: cancelado ? 'cancelado' : 'entregado',
      pasos: cancelado ? [['pendiente', horas], ['cancelado', horas - 25]] : [['pagado', horas], ['preparado', horas - 8], ['entregado', horas - 40]],
    }))
  }

  const clientas = CLIENTAS.map(([nombre], i) => ({
    id: `c-${i + 1}`, nombre, email: `clienta${i + 1}@ejemplo.com`, telefono: telefonoDe(i), dni: dniDe(i), clave: null, direccion: null, favoritos: [], fecha: hace(1400 - i * 55),
  }))
  // Cuenta para probar la tienda sin registrarse: clave "pikaras2027".
  Object.assign(clientas[0], {
    email: 'demo@pikaras.com',
    clave: { sal: 'demo-sal', hash: '1d70b12758cf5af3a89f33928520c7ce347d0a137f46cffced7e161f46729bc5' },
    direccion: { provincia: 'jujuy', localidad: 'La Quiaca', direccion: 'Av. España 845', codigoPostal: '4650', notas: 'Timbre 2' },
    favoritos: ['vestido-rubi', 'top-flecos'],
  })

  const movimientos = [
    { id: 3, fecha: hace(0.5), ubicacionId: 'mayorista', prendaId: 'vestido-noa', talle: 'M', disponible: -1, apartado: 1, motivo: 'Apartada para Minorista 1', quien: 'Belén (encargada)', ref: 'PL-103' },
    { id: 2, fecha: hace(4), ubicacionId: 'minorista-2', prendaId: 'top-luna', talle: 'M', disponible: 0, apartado: -1, motivo: 'En camino a Minorista 1', quien: 'Romina (encargada)', ref: 'PL-102' },
    { id: 1, fecha: hace(96), ubicacionId: 'minorista-1', prendaId: 'top-perla', talle: 'Único', disponible: 5, apartado: 0, motivo: 'Llegó de Mayorista', quien: 'Yamila', ref: 'TR-11' },
  ]

  const todosLosCanales = ['online', ...LOCALES.map((l) => l.id)]
  const fecha = (dias) => {
    const d = new Date(ahora + dias * 24 * HORA)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  const promos = [
    { id: 'promo-1', nombre: 'Brisa de temporada', tipo: 'porcentaje', valor: 20, alcance: { tipo: 'prenda', id: 'vestido-brisa' }, canales: ['online', 'minorista-1', 'minorista-2'], desde: fecha(-5), hasta: fecha(20), codigo: '', maximoUsos: 0, usos: 3, activa: true },
    { id: 'promo-2', nombre: 'Segundo top a mitad de precio', tipo: 'segunda', valor: 50, alcance: { tipo: 'categoria', id: 'tops' }, canales: ['online'], desde: fecha(-2), hasta: fecha(30), codigo: '', maximoUsos: 0, usos: 1, activa: true },
    { id: 'promo-3', nombre: 'Cupón de Instagram', tipo: 'porcentaje', valor: 15, alcance: { tipo: 'todo', id: '' }, canales: todosLosCanales, desde: '', hasta: fecha(60), codigo: 'PIKARAS15', maximoUsos: 100, usos: 12, activa: true },
  ]

  let numeroGasto = 0
  const gasto = (canal, concepto, monto, dias) => ({ id: ++numeroGasto, fecha: hace(dias * 24), canal, concepto, monto })
  const gastos = [
    gasto('mayorista', 'Alquiler del puesto', 380000, 12), gasto('minorista-1', 'Alquiler del puesto', 260000, 12), gasto('minorista-2', 'Alquiler del puesto', 260000, 12),
    gasto('mayorista', 'Luz', 42000, 8), gasto('online', 'Bolsas y etiquetas', 65000, 6), gasto('online', 'Publicidad en Instagram', 90000, 4),
  ]

  return {
    version: 3, prendas, stock, movimientos, ventas, cajas, pedidosLocales, traslados, pedidos, clientas, promos, gastos,
    arreglos: [], alertas: [], administradores: [], envios: structuredClone(ENVIOS),
    ajustes: { descuentoTransferencia: 0.1, minimoMayorista: 4, aviso: 'Envíos a todo el país y 10% off por transferencia' },
    contadores: { venta: numeroVenta, caja: numeroCaja, pedidoLocal: 103, traslado: 12, pedido: 1043, clienta: CLIENTAS.length, arqueo: numeroArqueo, promo: 3, gasto: numeroGasto, movimiento: 3 },
  }
}
