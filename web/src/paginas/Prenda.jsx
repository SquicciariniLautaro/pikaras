import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTienda } from '../estado/tienda.jsx'
import { CATEGORIAS, CUOTAS_SIN_INTERES, NEGOCIO } from '../datos/negocio.js'
import { cuota, pesos, stockTotal } from '../servicios/precios.js'
import { etiquetaPromo } from '../servicios/promos.js'
import Precio from '../componentes/Precio.jsx'
import TarjetaPrenda from '../componentes/TarjetaPrenda.jsx'
import VistaPrenda from '../componentes/VistaPrenda.jsx'
import { IconoBanco, IconoCamion, IconoCorazon, IconoFlecha, IconoLocal, IconoTarjeta, IconoWhatsApp } from '../componentes/Iconos.jsx'

const MEDIDAS = [
  ['XS', '78-82', '60-64', '84-88'],
  ['S', '82-86', '64-68', '88-92'],
  ['M', '86-90', '68-72', '92-96'],
  ['L', '90-96', '72-78', '96-102'],
]

// Con key: al pasar de una prenda a otra se reinicia el talle elegido.
export default function PaginaPrenda() {
  const { id } = useParams()
  return <Prenda key={id} id={id} />
}

function Prenda({ id }) {
  const { buscarPrenda, prendas, agregar, inicio, canal, clienta, favorito } = useTienda()
  const prenda = buscarPrenda(id)
  const [talle, setTalle] = useState(null)
  const [avisoTalle, setAvisoTalle] = useState(false)
  const [verMedidas, setVerMedidas] = useState(false)

  if (!prenda) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <p className="text-2xl font-extrabold">Esta prenda ya no está publicada</p>
        <Link to={inicio} className="boton mt-6">Volver al catálogo</Link>
      </div>
    )
  }

  const talles = Object.entries(prenda.stock)
  const agotada = stockTotal(prenda) === 0
  // Si hay un solo talle, ya queda elegido.
  const talleElegido = talle ?? (talles.length === 1 && talles[0][1] > 0 ? talles[0][0] : null)
  const quedan = talleElegido ? prenda.stock[talleElegido] : null
  const categoria = CATEGORIAS.find((c) => c.id === prenda.categoria)
  const parecidas = prendas.filter((p) => p.id !== prenda.id && p.categoria === prenda.categoria && stockTotal(p) > 0).slice(0, 4)
  const mensaje = encodeURIComponent(`Hola Pikaras! Quería consultar por el ${prenda.nombre} (${pesos(prenda.precio)}).`)

  function agregarALaBolsa() {
    if (!talleElegido) {
      setAvisoTalle(true)
      return
    }
    agregar(prenda.id, talleElegido)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 md:pt-10">
      <nav className="mb-5 flex items-center gap-1 text-[13px] text-humo" aria-label="Estás en">
        <IconoFlecha className="size-4" />
        <Link to={`${inicio}?categoria=${prenda.categoria}#catalogo`} className="hover:text-tinta">{categoria?.nombre}</Link>
      </nav>

      <div className="grid gap-8 md:grid-cols-[1.05fr_1fr] md:gap-14">
        <VistaPrenda prenda={prenda} />

        <div className="md:sticky md:top-28 md:self-start">
          {prenda.nuevo && <p className="mb-2 text-[13px] font-medium text-labial">Nuevo ingreso</p>}
          <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl">{prenda.nombre}</h1>
          <div className="mt-4"><Precio prenda={prenda} grande /></div>
          {canal !== 'mayorista' && (
            <p className="mt-1 text-sm text-humo">
              {CUOTAS_SIN_INTERES} cuotas sin interés de {pesos(cuota(prenda.oferta ?? prenda.precio, CUOTAS_SIN_INTERES))}
            </p>
          )}
          {prenda.promo.otra && (
            <p className="mt-3 inline-flex rounded-full bg-tinta px-3.5 py-1.5 text-sm font-medium text-white">{etiquetaPromo(prenda.promo.otra)}: {prenda.promo.otra.nombre}</p>
          )}

          <div className="mt-7 flex items-center gap-2.5 text-sm">
            <span className="size-4 rounded-full ring-1 ring-black/10" style={{ background: prenda.color.hex }} />
            <span>Color <strong className="font-semibold">{prenda.color.nombre}</strong></span>
          </div>

          <fieldset className="mt-6">
            <div className="flex items-baseline justify-between">
              <legend className="text-sm font-semibold">Talle</legend>
              {!talles.every(([t]) => t === 'Único') && (
                <button type="button" onClick={() => setVerMedidas(!verMedidas)} className="text-[13px] text-humo underline underline-offset-4 hover:text-tinta">
                  {verMedidas ? 'Ocultar medidas' : 'Ver medidas'}
                </button>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {talles.map(([t, n]) => (
                <button key={t} type="button" disabled={n === 0} aria-pressed={talleElegido === t}
                  onClick={() => { setTalle(t); setAvisoTalle(false) }}
                  className={`h-12 min-w-14 rounded-xl border px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:border-dashed disabled:text-neutral-300 disabled:line-through ${talleElegido === t ? 'border-tinta bg-tinta text-white' : 'border-linea hover:border-tinta'}`}>
                  {t}
                </button>
              ))}
            </div>
            {verMedidas && (
              <table className="mt-4 w-full animate-entrar text-left text-[13px]">
                <caption className="mb-2 text-left text-humo">Medidas del cuerpo en centímetros</caption>
                <thead><tr className="border-b border-linea">
                  <th className="py-1.5 font-semibold">Talle</th><th className="font-semibold">Busto</th><th className="font-semibold">Cintura</th><th className="font-semibold">Cadera</th>
                </tr></thead>
                <tbody>{MEDIDAS.map((fila) => (
                  <tr key={fila[0]} className="border-b border-linea/60">{fila.map((c, i) => <td key={i} className="py-1.5">{c}</td>)}</tr>
                ))}</tbody>
              </table>
            )}
            <p className={`mt-3 min-h-5 text-[13px] ${avisoTalle ? 'font-medium text-labial' : 'text-humo'}`} aria-live="polite">
              {avisoTalle ? 'Elegí un talle para agregarla a la bolsa.'
                : quedan === 1 ? 'Queda 1 sola en este talle.'
                  : quedan > 1 && quedan <= 3 ? `Quedan ${quedan} en este talle.` : ''}
            </p>
          </fieldset>

          <button type="button" className="boton mt-3 w-full py-4 text-[15px]" disabled={agotada} onClick={agregarALaBolsa}>
            {agotada ? 'Sin stock por ahora' : 'Agregar a la bolsa'}
          </button>
          <a href={`https://wa.me/${NEGOCIO.whatsapp}?text=${mensaje}`} target="_blank" rel="noreferrer" className="boton-borde mt-3 w-full">
            <IconoWhatsApp className="size-[18px]" /> Consultar por WhatsApp
          </a>

          {clienta && (
            <button type="button" onClick={() => favorito(prenda.id)} aria-pressed={clienta.favoritos.includes(prenda.id)} className="mt-4 flex w-full items-center justify-center gap-2 text-sm font-medium underline underline-offset-4">
              <IconoCorazon lleno={clienta.favoritos.includes(prenda.id)} className="size-5" /> {clienta.favoritos.includes(prenda.id) ? 'Está en tus favoritos' : 'Guardar en favoritos'}
            </button>
          )}

          <p className="mt-8 text-[15px] leading-relaxed">{prenda.descripcion}</p>

          <ul className="mt-8 divide-y divide-linea border-y border-linea text-sm">
            <li className="flex gap-3 py-3.5"><IconoCamion className="size-5 shrink-0" /><span>Envío por Andreani a todo el país. Gratis desde {pesos(150000)}.</span></li>
            <li className="flex gap-3 py-3.5"><IconoLocal className="size-5 shrink-0" /><span>Retiro sin cargo en cualquiera de los tres locales de Perico.</span></li>
            <li className="flex gap-3 py-3.5"><IconoTarjeta className="size-5 shrink-0" /><span>Mercado Pago: tarjeta, débito o dinero en cuenta.</span></li>
            <li className="flex gap-3 py-3.5"><IconoBanco className="size-5 shrink-0" /><span>Podés pagar una parte por transferencia y el resto con Mercado Pago.</span></li>
          </ul>
        </div>
      </div>

      {parecidas.length > 0 && (
        <section className="mt-20">
          <h2 className="text-2xl font-extrabold tracking-tight">También en {categoria?.nombre.toLowerCase()}</h2>
          <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-4">
            {parecidas.map((p) => <li key={p.id}><TarjetaPrenda prenda={p} /></li>)}
          </ul>
        </section>
      )}
    </div>
  )
}
