// Que tiene para hacer cada puerta. De aca salen los numeritos rojos.
import { faltaSeparar } from '../servicios/reglas.js'

export function pendientesDelLocal(b, localId) {
  const paraMandar = b.pedidosLocales.filter((p) => p.origen === localId && p.estado === 'pedido')
  const porRecibir = b.pedidosLocales.filter((p) => p.local === localId && p.estado === 'en-camino')
  const paraEntregar = b.pedidosLocales.filter((p) => p.local === localId && p.estado === 'recibido')
  const sinEncontrar = b.pedidosLocales.filter((p) => p.local === localId && p.estado === 'no-encontrado')
  const esperando = b.pedidosLocales.filter((p) => p.local === localId && p.estado === 'pedido')
  const separar = b.pedidos.filter((p) => p.estado === 'pagado' && faltaSeparar(p).includes(localId))
  const retiran = b.pedidos.filter((p) => p.estado === 'preparado' && p.entrega.localRetiro === localId && p.entrega.envioId === 'retiro')
  const trasladosMandar = b.traslados.filter((t) => t.desde === localId && t.estado === 'a-enviar')
  const trasladosRecibir = b.traslados.filter((t) => t.hasta === localId && t.estado === 'en-camino')
  const grupos = { paraMandar, porRecibir, paraEntregar, sinEncontrar, separar, retiran, trasladosMandar, trasladosRecibir }
  return { ...grupos, esperando, total: Object.values(grupos).reduce((s, g) => s + g.length, 0) }
}

export function pendientesDeLaCentral(b) {
  const deposito = b.pedidosLocales.filter((p) => p.origen === 'deposito' && p.estado === 'pedido')
  const salen = b.traslados.filter((t) => t.desde === 'deposito' && t.estado === 'a-enviar')
  const llegan = b.traslados.filter((t) => t.hasta === 'deposito' && t.estado === 'en-camino')
  return {
    deposito, salen, llegan,
    traslados: deposito.length + salen.length + llegan.length,
    online: b.pedidos.filter((p) => ['pendiente', 'pagado', 'preparado'].includes(p.estado) || (p.arrepentimiento && p.estado !== 'cancelado')).length,
    nuevos: b.pedidos.filter((p) => !p.visto).length,
  }
}
