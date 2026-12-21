// Datos fijos del negocio. Los marcados "DEMO" hay que confirmarlos con Pikaras.

export const NEGOCIO = {
  nombre: 'Pikaras',
  lema: 'Own your style.',
  instagram: 'pikaras_ok',
  // Numero del Instagram (388 15 4378953), en formato internacional para wa.me.
  whatsapp: '5493884378953',
  direccion: 'Perico, Jujuy', // DEMO: falta la direccion exacta del local
  horario: 'Lunes a sábado de 9:30 a 13 y de 17 a 21:30', // DEMO
  // DEMO: datos bancarios de ejemplo
  transferencia: { alias: 'PIKARAS.ROPA', titular: 'Pikaras', banco: 'Banco Macro' },
}

// Descuento por pagar todo con transferencia (0.10 = 10 %).
export const DESCUENTO_TRANSFERENCIA = 0.1

// Cuotas sin interes con Mercado Pago (DEMO).
export const CUOTAS_SIN_INTERES = 3

export const CATEGORIAS = [
  { id: 'vestidos', nombre: 'Vestidos' },
  { id: 'tops', nombre: 'Tops y blusas' },
  { id: 'conjuntos', nombre: 'Conjuntos' },
]

// Firma del pie: quien hizo el sitio.
export const FIRMA = {
  nombre: 'Lambda Soluciones Digitales',
  instagram: 'https://www.instagram.com/lambdasoluciones/',
}
