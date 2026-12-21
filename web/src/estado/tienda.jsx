// Estado de la demo: prendas, bolsa y pedidos, guardados en el navegador
// (localStorage). En el sistema real esto vive en la base de datos.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { PRENDAS_INICIALES } from '../datos/prendas.js'
import { PEDIDOS_INICIALES } from '../datos/pedidos.js'
import { siguienteNumero } from '../servicios/precios.js'

const Contexto = createContext(null)
const VERSION = 'v1'

function leer(clave, inicial) {
  try {
    const guardado = localStorage.getItem(`pikaras.${VERSION}.${clave}`)
    return guardado ? JSON.parse(guardado) : inicial
  } catch {
    return inicial
  }
}

function usarGuardado(clave, inicial) {
  const [valor, setValor] = useState(() => leer(clave, inicial))
  useEffect(() => {
    localStorage.setItem(`pikaras.${VERSION}.${clave}`, JSON.stringify(valor))
  }, [clave, valor])
  return [valor, setValor]
}

export function TiendaProvider({ children }) {
  const [prendas, setPrendas] = usarGuardado('prendas', PRENDAS_INICIALES)
  const [bolsa, setBolsa] = usarGuardado('bolsa', [])
  const [pedidos, setPedidos] = usarGuardado('pedidos', PEDIDOS_INICIALES)
  const [bolsaAbierta, setBolsaAbierta] = useState(false)

  const buscarPrenda = useCallback((id) => prendas.find((p) => p.id === id), [prendas])

  // La bolsa guarda solo id, talle y cantidad; el resto sale de la prenda.
  const itemsBolsa = useMemo(
    () =>
      bolsa
        .map((item) => {
          const prenda = buscarPrenda(item.prendaId)
          if (!prenda) return null
          const disponible = prenda.stock[item.talle] ?? 0
          return { ...item, prenda, precio: prenda.precio, disponible }
        })
        .filter(Boolean),
    [bolsa, buscarPrenda],
  )

  function agregar(prendaId, talle) {
    setBolsa((actual) => {
      const disponible = buscarPrenda(prendaId)?.stock[talle] ?? 0
      const existe = actual.find((i) => i.prendaId === prendaId && i.talle === talle)
      if (existe) {
        return actual.map((i) =>
          i === existe ? { ...i, cantidad: Math.min(i.cantidad + 1, disponible) } : i,
        )
      }
      return [...actual, { prendaId, talle, cantidad: 1 }]
    })
    setBolsaAbierta(true)
  }

  function cambiarCantidad(prendaId, talle, cantidad) {
    setBolsa((actual) =>
      actual
        .map((i) => (i.prendaId === prendaId && i.talle === talle ? { ...i, cantidad } : i))
        .filter((i) => i.cantidad > 0),
    )
  }

  // Crea el pedido y descuenta el stock del deposito (queda reservado).
  function crearPedido({ cliente, entrega, pago, cuentas }) {
    const numero = siguienteNumero(pedidos)
    const items = itemsBolsa.map((i) => ({
      prendaId: i.prendaId,
      nombre: i.prenda.nombre,
      foto: i.prenda.foto,
      color: i.prenda.color.nombre,
      talle: i.talle,
      cantidad: i.cantidad,
      precio: i.precio,
    }))
    const pedido = {
      numero,
      fecha: new Date().toISOString(),
      cliente,
      entrega,
      pago,
      cuentas,
      items,
      estado: pago.forma === 'mercadopago' ? 'pagado' : 'pendiente',
      seguimiento: '',
    }
    setPedidos((actual) => [pedido, ...actual])
    setPrendas((actual) =>
      actual.map((p) => {
        const vendidas = items.filter((i) => i.prendaId === p.id)
        if (!vendidas.length) return p
        const stock = { ...p.stock }
        for (const v of vendidas) stock[v.talle] = Math.max((stock[v.talle] ?? 0) - v.cantidad, 0)
        return { ...p, stock }
      }),
    )
    setBolsa([])
    return pedido
  }

  function actualizarPedido(numero, cambios) {
    setPedidos((actual) => actual.map((p) => (p.numero === numero ? { ...p, ...cambios } : p)))
  }

  function ajustarStock(prendaId, talle, delta) {
    setPrendas((actual) =>
      actual.map((p) =>
        p.id === prendaId
          ? { ...p, stock: { ...p.stock, [talle]: Math.max((p.stock[talle] ?? 0) + delta, 0) } }
          : p,
      ),
    )
  }

  function cambiarPrecio(prendaId, precio) {
    setPrendas((actual) => actual.map((p) => (p.id === prendaId ? { ...p, precio } : p)))
  }

  function reiniciarDemo() {
    setPrendas(PRENDAS_INICIALES)
    setPedidos(PEDIDOS_INICIALES)
    setBolsa([])
  }

  const valor = {
    prendas,
    buscarPrenda,
    itemsBolsa,
    bolsaAbierta,
    setBolsaAbierta,
    agregar,
    cambiarCantidad,
    pedidos,
    crearPedido,
    actualizarPedido,
    ajustarStock,
    cambiarPrecio,
    reiniciarDemo,
  }
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTienda() {
  return useContext(Contexto)
}
