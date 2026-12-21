// Pedidos de ejemplo para que el panel de la demo no arranque vacio.

// Carpeta donde se publica el sitio ('/' en la PC, '/pikaras/' en GitHub Pages).
const B = import.meta.env.BASE_URL

export const ESTADOS = {
  pendiente: { nombre: 'Esperando pago', color: 'bg-amber-100 text-amber-900' },
  pagado: { nombre: 'Pagado, a preparar', color: 'bg-rose-100 text-vino' },
  preparado: { nombre: 'Preparado', color: 'bg-sky-100 text-sky-900' },
  despachado: { nombre: 'Enviado', color: 'bg-violet-100 text-violet-900' },
  entregado: { nombre: 'Entregado', color: 'bg-emerald-100 text-emerald-900' },
}

export const ORDEN_ESTADOS = ['pendiente', 'pagado', 'preparado', 'despachado', 'entregado']

function hace(horas) {
  return new Date(Date.now() - horas * 3600 * 1000).toISOString()
}

export const PEDIDOS_INICIALES = [
  {
    numero: 'PK-1040',
    fecha: hace(3),
    cliente: { nombre: 'Micaela Vilte', telefono: '388 15 412 7788', dni: '43123456' },
    entrega: {
      envioId: 'andreani-domicilio', provincia: 'jujuy', localidad: 'La Quiaca',
      direccion: 'Av. España 845', codigoPostal: '4650', notas: 'Timbre 2',
    },
    pago: { forma: 'combinado' },
    cuentas: { prendas: 75800, descuento: 0, envio: 6900, total: 82700, partes: { mercadoPago: 32700, transferencia: 50000 } },
    items: [
      { prendaId: 'vestido-canela', nombre: 'Vestido Canela', foto: `${B}prendas/prenda11.jpg`, color: 'Chocolate', talle: 'M', cantidad: 1, precio: 45900 },
      { prendaId: 'blusa-estrella', nombre: 'Blusa Estrella', foto: `${B}prendas/prenda07.jpg`, color: 'Negro', talle: 'Único', cantidad: 1, precio: 29900 },
    ],
    estado: 'pagado',
    seguimiento: '',
  },
  {
    numero: 'PK-1039',
    fecha: hace(26),
    cliente: { nombre: 'Agustina Mamaní', telefono: '387 15 566 1020', dni: '42987654' },
    entrega: {
      envioId: 'andreani-sucursal', provincia: 'salta', localidad: 'San Ramón de la Nueva Orán',
      direccion: 'Sucursal Andreani Orán', codigoPostal: '4530', notas: '',
    },
    pago: { forma: 'transferencia' },
    cuentas: { prendas: 41900, descuento: 4200, envio: 5900, total: 43600, partes: { mercadoPago: 0, transferencia: 43600 } },
    items: [
      { prendaId: 'vestido-zebra', nombre: 'Vestido Zebra', foto: `${B}prendas/prenda12.jpg`, color: 'Animal print', talle: 'S', cantidad: 1, precio: 41900 },
    ],
    estado: 'despachado',
    seguimiento: '360002417853210',
  },
  {
    numero: 'PK-1038',
    fecha: hace(52),
    cliente: { nombre: 'Rocío Tolaba', telefono: '388 15 600 3311', dni: '44556677' },
    entrega: { envioId: 'retiro', provincia: 'jujuy', localidad: 'Perico', direccion: '', codigoPostal: '', notas: '' },
    pago: { forma: 'mercadopago' },
    cuentas: { prendas: 47800, descuento: 0, envio: 0, total: 47800, partes: { mercadoPago: 47800, transferencia: 0 } },
    items: [
      { prendaId: 'top-perla', nombre: 'Top Perla', foto: `${B}prendas/prenda02.jpg`, color: 'Blanco', talle: 'Único', cantidad: 1, precio: 24900 },
      { prendaId: 'top-luna', nombre: 'Top Luna', foto: `${B}prendas/prenda08.jpg`, color: 'Negro', talle: 'S', cantidad: 1, precio: 22900 },
    ],
    estado: 'entregado',
    seguimiento: '',
  },
]
