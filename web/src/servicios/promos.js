// Promos y descuentos. Regla del negocio: NO se suman. De todas las que valen se
// aplica la que mas le conviene a la clienta.

export const TIPOS_PROMO = {
  porcentaje: { nombre: 'Porcentaje', pideValor: true },
  '2x1': { nombre: '2x1', pideValor: false },
  segunda: { nombre: 'Segunda unidad', pideValor: true },
}

// Una promo vale si esta prendida, dentro de sus fechas, en ese canal (un local o
// la tienda online), con usos disponibles y, si es un cupon, con el codigo escrito.
export function valePromo(promo, { canal, codigo = '', ahora = new Date() }) {
  if (!promo.activa) return false
  if (!promo.canales.includes(canal)) return false
  if (promo.desde && ahora < new Date(`${promo.desde}T00:00:00`)) return false
  if (promo.hasta && ahora > new Date(`${promo.hasta}T23:59:59`)) return false
  if (promo.maximoUsos && promo.usos >= promo.maximoUsos) return false
  if (promo.codigo && promo.codigo.toUpperCase() !== codigo.trim().toUpperCase()) return false
  return true
}

export function alcanza(promo, prenda) {
  if (promo.alcance.tipo === 'todo') return true
  if (promo.alcance.tipo === 'categoria') return prenda.categoria === promo.alcance.id
  return prenda.id === promo.alcance.id
}

// items: [{ prenda, precio, cantidad }]
export function descuentoDe(promo, items) {
  const alcanzados = items.filter((i) => alcanza(promo, i.prenda))
  if (promo.tipo === 'porcentaje') {
    return Math.round(alcanzados.reduce((s, i) => s + (i.precio * i.cantidad * promo.valor) / 100, 0))
  }
  // 2x1 y segunda unidad: se arman pares de mayor a menor y el descuento va
  // sobre la mas barata de cada par.
  const unidades = alcanzados.flatMap((i) => Array(i.cantidad).fill(i.precio)).sort((a, b) => b - a)
  const parte = promo.tipo === '2x1' ? 1 : promo.valor / 100
  return Math.round(unidades.reduce((s, precio, n) => (n % 2 === 1 ? s + precio * parte : s), 0))
}

export function mejorPromo(promos, items, condiciones) {
  let mejor = { promo: null, descuento: 0 }
  for (const promo of promos) {
    if (!valePromo(promo, condiciones)) continue
    const descuento = descuentoDe(promo, items)
    if (descuento > mejor.descuento) mejor = { promo, descuento }
  }
  return mejor
}

// Para la tarjeta de una prenda: la mejor promo sin cupon que se ve en el precio.
export function promoVisible(promos, prenda, canal) {
  const validas = promos.filter((p) => !p.codigo && valePromo(p, { canal }) && alcanza(p, prenda))
  const porcentaje = validas.filter((p) => p.tipo === 'porcentaje').sort((a, b) => b.valor - a.valor)[0]
  const otra = validas.find((p) => p.tipo !== 'porcentaje')
  return { porcentaje, otra }
}

export function etiquetaPromo(promo) {
  if (promo.tipo === 'porcentaje') return `${promo.valor}% off`
  if (promo.tipo === '2x1') return '2x1'
  return `2da al ${100 - promo.valor}%`
}
