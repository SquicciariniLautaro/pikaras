// Lo que ve la tienda online: el catalogo segun desde donde se entro, la bolsa y
// la cuenta de la clienta. Los datos salen de la misma base que usan los locales
// y la Casa Central.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { urlFoto } from '../componentes/foto.js'
import { LOCALES } from '../datos/locales.js'
import { coincide, huella } from '../servicios/claves.js'
import { promoVisible } from '../servicios/promos.js'
import {
  actualizarClienta, alternarFavorito, buscarPorCorreo, cambiarClave, cotizar, cotizarOnline, crearPedidoOnline, disponibleOnline, precioDe, registrarClienta,
} from '../servicios/reglas.js'
import { baseActual, hacer, useBase } from './base.js'

const Contexto = createContext(null)

function usarGuardado(clave, inicial, donde = localStorage) {
  const [valor, setValor] = useState(() => {
    try {
      return JSON.parse(donde.getItem(clave)) ?? inicial
    } catch {
      return inicial
    }
  })
  useEffect(() => {
    try {
      donde.setItem(clave, JSON.stringify(valor))
    } catch {
      // Sin almacenamiento: dura hasta cerrar la pagina.
    }
  }, [clave, valor, donde])
  return [valor, setValor]
}

export function TiendaProvider({ children }) {
  const base = useBase()
  const { pathname } = useLocation()

  // Desde que catalogo se compra: el general ("online") o el de un local. Lo marca
  // la direccion de inicio y se recuerda al entrar a una prenda o a la compra.
  const [recordado, setRecordado] = usarGuardado('pikaras.canal', 'online', sessionStorage)
  const deLaRuta = pathname === '/' ? 'online' : LOCALES.find((l) => pathname === `/catalogo/${l.id}`)?.id
  const canal = deLaRuta ?? recordado
  useEffect(() => { setRecordado(canal) }, [canal, setRecordado])
  const local = LOCALES.find((l) => l.id === canal) ?? null
  const inicio = local ? `/catalogo/${local.id}` : '/'

  // Una bolsa por catalogo, para no mezclar precios por mayor y por menor.
  const [bolsas, setBolsas] = usarGuardado('pikaras.bolsas', {})
  const [cupon, setCupon] = useState('')
  const [bolsaAbierta, setBolsaAbierta] = useState(false)
  const [clientaId, setClientaId] = usarGuardado('pikaras.clienta', null)
  const clienta = base.clientas.find((c) => c.id === clientaId) ?? null

  const prendas = useMemo(() => base.prendas.map((p) => {
    const precio = precioDe(p, canal)
    const promo = promoVisible(base.promos, p, canal)
    return {
      ...p, precio, promo, foto: urlFoto(p.foto),
      oferta: promo.porcentaje ? Math.round(precio * (1 - promo.porcentaje.valor / 100)) : null,
      stock: Object.fromEntries(p.talles.map((t) => [t, disponibleOnline(base, canal, p.id, t)])),
    }
  }), [base, canal])
  const buscarPrenda = useCallback((id) => prendas.find((p) => p.id === id), [prendas])

  const itemsBolsa = useMemo(() => (bolsas[canal] ?? []).map((item) => {
    const prenda = buscarPrenda(item.prendaId)
    return prenda && { ...item, prenda, precio: prenda.precio, disponible: prenda.stock[item.talle] ?? 0 }
  }).filter(Boolean), [bolsas, canal, buscarPrenda])
  const promoBolsa = useMemo(() => cotizar(base, { canal, items: itemsBolsa.map(({ prendaId, talle, cantidad }) => ({ prendaId, talle, cantidad })), codigo: cupon }), [base, canal, itemsBolsa, cupon])

  const cambiarBolsa = (f) => setBolsas((todas) => ({ ...todas, [canal]: f(todas[canal] ?? []) }))

  function agregar(prendaId, talle) {
    const disponible = buscarPrenda(prendaId)?.stock[talle] ?? 0
    cambiarBolsa((actual) => {
      const existe = actual.find((i) => i.prendaId === prendaId && i.talle === talle)
      if (existe) return actual.map((i) => (i === existe ? { ...i, cantidad: Math.min(i.cantidad + 1, disponible) } : i))
      return [...actual, { prendaId, talle, cantidad: 1 }]
    })
    setBolsaAbierta(true)
  }

  function cambiarCantidad(prendaId, talle, cantidad) {
    cambiarBolsa((actual) => actual.map((i) => (i.prendaId === prendaId && i.talle === talle ? { ...i, cantidad } : i)).filter((i) => i.cantidad > 0))
  }

  // El total que se muestra sale de la misma cuenta que despues hace la base.
  const cuentasDe = ({ entrega, pago, montoTransferencia }) => cotizarOnline(base, { canal, items: itemsBolsa.map(({ prendaId, talle, cantidad }) => ({ prendaId, talle, cantidad })), codigo: cupon, entrega, pago, montoTransferencia })

  // La tienda manda solo que prenda, talle y cuantas: el precio lo pone la base.
  function crearPedido(datos) {
    const items = (bolsas[canal] ?? []).map(({ prendaId, talle, cantidad }) => ({ prendaId, talle, cantidad }))
    const r = hacer(crearPedidoOnline, { ...datos, canal, items, codigo: cupon, clientaId: clienta?.id })
    if (r.ok) {
      cambiarBolsa(() => [])
      setCupon('')
    }
    return r
  }

  async function registrar({ clave, ...datos }) {
    const r = hacer(registrarClienta, { ...datos, clave: await huella(clave) })
    if (r.ok) setClientaId(r.id)
    return r
  }
  async function entrar(email, clave) {
    const c = buscarPorCorreo(baseActual(), email)
    // El mismo mensaje en los dos casos: no se delata que correos tienen cuenta.
    if (!(await coincide(clave, c?.clave))) return { ok: false, error: 'El correo o la contraseña no coinciden.' }
    setClientaId(c.id)
    return { ok: true }
  }
  async function cambiarMiClave(actual, nueva) {
    if (!(await coincide(actual, clienta.clave))) return { ok: false, error: 'La contraseña actual no es esa.' }
    return hacer(cambiarClave, { id: clienta.id, clave: await huella(nueva) })
  }
  // En el sistema real esto pasa al abrir el link que llega por correo.
  async function recuperarClave(email, nueva) {
    const c = buscarPorCorreo(baseActual(), email)
    if (!c) return { ok: false, error: 'Ese link ya no sirve. Pedí uno nuevo.' }
    const r = hacer(cambiarClave, { id: c.id, clave: await huella(nueva) })
    if (r.ok) setClientaId(c.id)
    return r
  }

  const valor = {
    canal, local, inicio, prendas, buscarPrenda, ajustes: base.ajustes, envios: base.envios.filter((e) => e.activo), todosLosEnvios: base.envios,
    itemsBolsa, promoBolsa, cupon, setCupon, bolsaAbierta, setBolsaAbierta, agregar, cambiarCantidad,
    pedidos: base.pedidos, crearPedido, cuentasDe,
    clienta, registrar, entrar, salir: () => setClientaId(null), cambiarMiClave, recuperarClave,
    guardarDatos: (cambios) => hacer(actualizarClienta, { id: clienta.id, cambios }),
    favorito: (prendaId) => hacer(alternarFavorito, { id: clienta?.id, prendaId }),
  }
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTienda() {
  return useContext(Contexto)
}
