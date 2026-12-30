// Formas de entrega y tarifas por zona con las que arranca la demo. Despues se
// cambian desde Casa Central > Tienda online. Pikaras todavia no tiene cuenta con
// ningun correo: el seguimiento se carga a mano.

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
    activo: true,
    nombre: 'Retiro en el local',
    detalle: 'Elegís en cuál de los tres. Te avisamos por WhatsApp cuando está listo.',
    plazo: 'Listo en 24 h',
    pideDireccion: false,
    precios: { jujuy: 0, salta: 0, otra: 0 },
  },
  {
    id: 'andreani-domicilio',
    activo: true,
    nombre: 'Andreani a domicilio',
    detalle: 'Te llega a tu casa con número de seguimiento.',
    plazo: '2 a 5 días hábiles',
    seguimiento: 'https://www.andreani.com/',
    pideDireccion: true,
    gratisDesde: 150000,
    precios: { jujuy: 6900, salta: 7900, otra: 11900 },
  },
  {
    id: 'andreani-sucursal',
    activo: true,
    nombre: 'Andreani a sucursal',
    detalle: 'Lo retirás en la sucursal Andreani más cercana.',
    plazo: '2 a 5 días hábiles',
    seguimiento: 'https://www.andreani.com/',
    pideDireccion: true,
    gratisDesde: 150000,
    precios: { jujuy: 5200, salta: 5900, otra: 8900 },
  },
  {
    id: 'via-cargo',
    activo: true,
    nombre: 'Vía Cargo',
    detalle: 'Lo retirás en la terminal de tu ciudad. El envío se paga al retirar.',
    plazo: '1 a 3 días hábiles',
    seguimiento: 'https://www.viacargo.com.ar/',
    pideDireccion: true,
    pagaAlRetirar: true,
    precios: { jujuy: 0, salta: 0, otra: 0 },
  },
  {
    id: 'correo-argentino',
    activo: false,
    nombre: 'Correo Argentino',
    detalle: 'A domicilio o a la sucursal del correo.',
    plazo: '3 a 6 días hábiles',
    seguimiento: 'https://www.correoargentino.com.ar/',
    pideDireccion: true,
    gratisDesde: 150000,
    precios: { jujuy: 5900, salta: 6900, otra: 9900 },
  },
  {
    id: 'buspack',
    activo: false,
    nombre: 'Buspack',
    detalle: 'Lo retirás en la terminal de tu ciudad. El envío se paga al retirar.',
    plazo: '1 a 3 días hábiles',
    seguimiento: 'https://www.buspack.com.ar/',
    pideDireccion: true,
    pagaAlRetirar: true,
    precios: { jujuy: 0, salta: 0, otra: 0 },
  },
]
