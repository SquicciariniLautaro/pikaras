// Por donde pasa un pedido de la tienda online.

export const ESTADOS = {
  pendiente: { nombre: 'Esperando pago', color: 'bg-amber-100 text-amber-900' },
  pagado: { nombre: 'Pagado, a preparar', color: 'bg-rose-100 text-vino' },
  preparado: { nombre: 'Preparado', color: 'bg-sky-100 text-sky-900' },
  despachado: { nombre: 'Enviado', color: 'bg-violet-100 text-violet-900' },
  entregado: { nombre: 'Entregado', color: 'bg-emerald-100 text-emerald-900' },
  cancelado: { nombre: 'Cancelado', color: 'bg-neutral-200 text-neutral-700' },
}

export const ORDEN_ESTADOS = ['pendiente', 'pagado', 'preparado', 'despachado', 'entregado']
