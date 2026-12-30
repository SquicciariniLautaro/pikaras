import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTienda } from '../estado/tienda.jsx'
import { cantidadPrendas, pesos, subtotal } from '../servicios/precios.js'
import { ubicacion } from '../datos/locales.js'
import { IconoCerrar } from './Iconos.jsx'
import Cantidad from './Cantidad.jsx'

// Cajon lateral con lo que la clienta va eligiendo.
export default function Bolsa() {
  const { itemsBolsa, bolsaAbierta, setBolsaAbierta, cambiarCantidad, promoBolsa, canal, local, ajustes } = useTienda()
  const navegar = useNavigate()
  const total = subtotal(itemsBolsa) - promoBolsa.descuento
  const faltan = canal === 'mayorista' ? ajustes.minimoMayorista - cantidadPrendas(itemsBolsa) : 0

  useEffect(() => {
    if (!bolsaAbierta) return
    const cerrarConEsc = (e) => e.key === 'Escape' && setBolsaAbierta(false)
    document.addEventListener('keydown', cerrarConEsc)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', cerrarConEsc)
      document.body.style.overflow = ''
    }
  }, [bolsaAbierta, setBolsaAbierta])

  if (!bolsaAbierta) return null

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Tu bolsa">
      <button type="button" aria-label="Cerrar la bolsa" onClick={() => setBolsaAbierta(false)}
        className="absolute inset-0 animate-entrar bg-black/40" />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md animate-cajon flex-col bg-white">
        <div className="flex items-center justify-between border-b border-linea px-5 py-4">
          <h2 className="text-lg font-semibold">Tu bolsa{local && <span className="block text-[13px] font-normal text-humo">Catálogo de {ubicacion(canal).nombre}</span>}</h2>
          <button type="button" onClick={() => setBolsaAbierta(false)} className="-mr-2 rounded-full p-2 hover:bg-polvo" aria-label="Cerrar">
            <IconoCerrar />
          </button>
        </div>

        {itemsBolsa.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <p className="text-2xl font-extrabold tracking-tight">Tu bolsa está vacía</p>
            <p className="text-sm text-humo">Elegí tu talle en cualquier prenda y tocá "Agregar a la bolsa".</p>
            <button type="button" className="boton mt-2" onClick={() => setBolsaAbierta(false)}>Ver prendas</button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-linea overflow-y-auto px-5">
              {itemsBolsa.map((item) => (
                <li key={item.prendaId + item.talle} className="flex gap-4 py-4">
                  <Link to={`/prenda/${item.prendaId}`} onClick={() => setBolsaAbierta(false)} className="shrink-0">
                    <img src={item.prenda.foto} alt="" className="h-28 w-20 rounded-lg object-cover object-[50%_35%]" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="font-semibold">{item.prenda.nombre}</p>
                    <p className="text-[13px] text-humo">Talle {item.talle}, {item.prenda.color.nombre}</p>
                    <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                      <Cantidad
                        valor={item.cantidad}
                        maximo={item.disponible}
                        alCambiar={(n) => cambiarCantidad(item.prendaId, item.talle, n)}
                      />
                      <p className="font-semibold">{pesos(item.precio * item.cantidad)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-linea px-5 pt-4 pb-6">
              {promoBolsa.promo && (
                <div className="mb-1 flex justify-between gap-3 text-sm text-vino"><span>{promoBolsa.promo.nombre}</span><span className="font-medium">−{pesos(promoBolsa.descuento)}</span></div>
              )}
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-humo">Subtotal</span>
                <span className="text-xl font-semibold">{pesos(total)}</span>
              </div>
              <p className="mt-3 text-[13px] text-humo">
                {faltan > 0 ? `La compra mayorista arranca en ${ajustes.minimoMayorista} prendas: te ${faltan === 1 ? 'falta' : 'faltan'} ${faltan}.` : 'El envío se calcula en el paso siguiente.'}
              </p>
              <button type="button" className="boton mt-4 w-full" disabled={faltan > 0}
                onClick={() => { setBolsaAbierta(false); navegar('/compra') }}>
                Finalizar compra
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
