// Precio de una prenda en la tienda: con la promo si la hay, y el de transferencia
// solo cuando es mejor (los descuentos no se suman).
import { useTienda } from '../estado/tienda.jsx'
import { pesos, precioTransferencia } from '../servicios/precios.js'

export default function Precio({ prenda, grande, chico }) {
  const { ajustes } = useTienda()
  const final = prenda.oferta ?? prenda.precio
  const transferencia = precioTransferencia(prenda.precio, ajustes.descuentoTransferencia)
  const lista = prenda.oferta && <s className={`ml-2 font-normal opacity-70 ${grande ? 'text-lg' : 'text-[12px]'}`}>{pesos(prenda.precio)}</s>
  if (chico) return <p className="text-[13px] font-semibold">{pesos(final)}{lista}</p>
  return (
    <>
      <p className={grande ? 'text-2xl font-semibold' : 'mt-0.5 text-[15px] font-semibold'}>{pesos(final)}{lista}</p>
      {transferencia < final && (
        grande
          ? <p className="mt-2 mb-1 inline-flex rounded-full bg-polvo px-3.5 py-1.5 text-sm font-medium text-vino">{pesos(transferencia)} pagando por transferencia</p>
          : <p className="text-[12px] text-vino">{pesos(transferencia)} con transferencia</p>
      )}
    </>
  )
}
