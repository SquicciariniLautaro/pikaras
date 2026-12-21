// Formas de entrega y tarifas por zona. Todo DEMO: Pikaras todavia no tiene
// cuenta con Andreani ni tarifas definidas.

export const PROVINCIAS = [
  { id: 'jujuy', nombre: 'Jujuy' },
  { id: 'salta', nombre: 'Salta' },
  { id: 'otra', nombre: 'Otra provincia' },
]

// Localidades que se sugieren al escribir (de donde vienen las clientas hoy).
export const LOCALIDADES = {
  jujuy: [
    'Perico', 'San Salvador de Jujuy', 'Palpalá', 'San Pedro de Jujuy', 'El Carmen',
    'Monterrico', 'Libertador Gral. San Martín', 'Tilcara', 'Humahuaca', 'Purmamarca',
    'Abra Pampa', 'La Quiaca',
  ],
  salta: ['Salta', 'San Ramón de la Nueva Orán', 'Tartagal', 'General Güemes', 'Metán'],
  otra: [],
}

export const ENVIOS = [
  {
    id: 'retiro',
    nombre: 'Retiro en el local',
    detalle: 'Perico, Jujuy. Te avisamos por WhatsApp cuando está listo.',
    plazo: 'Listo en 24 h',
    pideDireccion: false,
    precios: { jujuy: 0, salta: 0, otra: 0 },
  },
  {
    id: 'andreani-domicilio',
    nombre: 'Andreani a domicilio',
    detalle: 'Te llega a tu casa con número de seguimiento.',
    plazo: '2 a 5 días hábiles',
    pideDireccion: true,
    gratisDesde: 150000,
    precios: { jujuy: 6900, salta: 7900, otra: 11900 },
  },
  {
    id: 'andreani-sucursal',
    nombre: 'Andreani a sucursal',
    detalle: 'Lo retirás en la sucursal Andreani más cercana.',
    plazo: '2 a 5 días hábiles',
    pideDireccion: true,
    gratisDesde: 150000,
    precios: { jujuy: 5200, salta: 5900, otra: 8900 },
  },
  {
    id: 'via-cargo',
    nombre: 'Vía Cargo',
    detalle: 'Lo retirás en la terminal de tu ciudad. El envío se paga al retirar.',
    plazo: '1 a 3 días hábiles',
    pideDireccion: true,
    pagaAlRetirar: true,
    precios: { jujuy: 0, salta: 0, otra: 0 },
  },
]
