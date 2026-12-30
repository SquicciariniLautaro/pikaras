// Los lugares donde puede haber mercaderia. Abrir un local nuevo es sumar una
// linea aca (en el sistema real, darlo de alta desde la Casa Central).
// Direcciones y personas son DEMO.
// color: el del local en graficos y puntitos. fondo: el mismo mas oscuro, para el
// encabezado con letras blancas.

export const UBICACIONES = [
  { id: 'deposito', nombre: 'Depósito', corto: 'Depósito', lugar: 'Dirección a confirmar', color: '#0b8f7f', vende: false },
  { id: 'mayorista', nombre: 'Pikaras Mayorista', corto: 'Mayorista', lugar: 'Feria mayorista, Perico', color: '#a3203f', fondo: '#7d1830', vende: true, equipo: ['Carla (encargada)', 'Sofía'] },
  { id: 'minorista-1', nombre: 'Pikaras Minorista 1', corto: 'Minorista 1', lugar: 'Feria minorista, Perico', color: '#ee3fa3', fondo: '#b8136f', vende: true, equipo: ['Belén (encargada)', 'Yamila'] },
  { id: 'minorista-2', nombre: 'Pikaras Minorista 2', corto: 'Minorista 2', lugar: 'Feria minorista, Perico', color: '#5b4bd6', fondo: '#43359f', vende: true, equipo: ['Romina (encargada)', 'Tatiana'] },
]

export const LOCALES = UBICACIONES.filter((u) => u.vende)

// Por donde entra una venta: los tres locales y la tienda online, que despacha
// desde el deposito (por eso comparten color).
export const CANALES = [...LOCALES, { id: 'online', nombre: 'Tienda online', corto: 'Tienda online', color: '#0b8f7f' }]

export function ubicacion(id) {
  return UBICACIONES.find((u) => u.id === id) ?? CANALES.find((c) => c.id === id)
}

export function esLocal(id) {
  return LOCALES.some((l) => l.id === id)
}

export const MEDIOS = [
  { id: 'efectivo', nombre: 'Efectivo' },
  { id: 'transferencia', nombre: 'Transferencia' },
  { id: 'mercadopago', nombre: 'Mercado Pago' },
  { id: 'tarjeta', nombre: 'Tarjeta' },
]

export function nombreMedio(id) {
  return MEDIOS.find((m) => m.id === id)?.nombre ?? id
}
