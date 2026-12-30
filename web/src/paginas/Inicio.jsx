import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { useTienda } from '../estado/tienda.jsx'
import { CATEGORIAS, NEGOCIO } from '../datos/negocio.js'
import { stockTotal } from '../servicios/precios.js'
import Paginas, { usePaginas } from '../componentes/Paginas.jsx'
import Precio from '../componentes/Precio.jsx'
import TarjetaPrenda from '../componentes/TarjetaPrenda.jsx'
import { IconoWhatsApp } from '../componentes/Iconos.jsx'

// Carpeta donde se publica el sitio ('/' en la PC, '/pikaras/' en GitHub Pages).
const B = import.meta.env.BASE_URL

// Los "destacados" de Instagram hacen de categorias: es lo que las clientas ya conocen.
const DESTACADOS = [
  { id: 'todo', nombre: 'Todo', foto: `${B}prendas/prenda01.jpg` },
  { id: 'nuevo', nombre: 'Lo nuevo', foto: `${B}prendas/prenda06.jpg` },
  { id: 'vestidos', nombre: 'Vestidos', foto: `${B}prendas/prenda09.jpg` },
  { id: 'tops', nombre: 'Tops', foto: `${B}prendas/prenda05.jpg` },
  { id: 'conjuntos', nombre: 'Conjuntos', foto: `${B}prendas/prenda06.jpg` },
  { id: 'brillo', nombre: 'Brillos', foto: `${B}prendas/prenda11.jpg` },
]

const TALLES = ['XS', 'S', 'M', 'L', 'XL', 'Único']

const PASOS = [
  { titulo: 'Elegí tu talle', texto: 'Ves el stock real: si está en la página, está para mandarte.' },
  { titulo: 'Pagá como te quede cómodo', texto: 'Mercado Pago, transferencia con 10% off, o una parte con cada uno.' },
  { titulo: 'Te lo mandamos', texto: 'Andreani a tu casa o sucursal, Vía Cargo a la terminal, o lo retirás en cualquiera de los tres locales de Perico.' },
]

export default function Inicio() {
  const { prendas, local, canal, ajustes } = useTienda()
  const [parametros, setParametros] = useSearchParams()
  const categoria = parametros.get('categoria') ?? 'todo'
  const [talle, setTalle] = useState(null)
  const [orden, setOrden] = useState('novedades')

  // Los links del menu ("/?categoria=tops#catalogo") bajan hasta el catalogo.
  const { hash } = useLocation()
  useEffect(() => {
    if (hash === '#catalogo') document.getElementById('catalogo')?.scrollIntoView()
  }, [hash, categoria])

  const recientes = prendas.filter((p) => p.nuevo && stockTotal(p) > 0)

  const visibles = useMemo(() => {
    let lista = prendas.filter((p) => {
      if (categoria === 'nuevo') return p.nuevo
      if (categoria === 'brillo') return p.brillo
      if (categoria !== 'todo') return p.categoria === categoria
      return true
    })
    if (talle) lista = lista.filter((p) => (p.stock[talle] ?? 0) > 0)
    if (orden === 'menor') lista = [...lista].sort((a, b) => a.precio - b.precio)
    if (orden === 'mayor') lista = [...lista].sort((a, b) => b.precio - a.precio)
    // Lo agotado siempre al final.
    return [...lista].sort((a, b) => (stockTotal(a) === 0) - (stockTotal(b) === 0))
  }, [prendas, categoria, talle, orden])

  // De a 12 y no de a 10: asi las filas de 2, 3 y 4 fotos quedan completas.
  const paginas = usePaginas(visibles, { clave: `${canal} ${categoria} ${talle} ${orden}`, por: 12 })

  function elegirCategoria(id) {
    setParametros(id === 'todo' ? {} : { categoria: id }, { preventScrollReset: true, replace: true })
  }

  const tituloCatalogo =
    categoria === 'todo' ? 'Todo el catálogo'
      : categoria === 'nuevo' ? 'Lo nuevo'
        : categoria === 'brillo' ? 'Brillos'
          : CATEGORIAS.find((c) => c.id === categoria)?.nombre

  return (
    <>
      {/* Portada: el lema de la marca y los ingresos como si fueran reels. */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 md:grid md:grid-cols-[1fr_1.25fr] md:items-end md:gap-12 md:pt-16">
        <div className="md:pb-4">
          {local && (
            <p className="mb-5 max-w-sm text-sm">
              <strong className="text-lg font-extrabold">{local.nombre}</strong><br />
              {local.lugar}. {canal === 'mayorista' ? `Precios por mayor desde ${ajustes.minimoMayorista} prendas.` : 'Comprás online y lo retirás acá o te lo mandamos.'}
            </p>
          )}
          <h1 className="text-[64px] leading-[0.9] font-extrabold tracking-[-0.05em] sm:text-[96px] lg:text-[120px]">
            Own your style.<span aria-hidden="true" className="ml-1 align-[0.1em] text-[0.55em]">💋</span>
          </h1>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#catalogo" className="boton">Ver el catálogo</a>
            <a href={`https://wa.me/${NEGOCIO.whatsapp}`} target="_blank" rel="noreferrer" className="boton-borde">
              <IconoWhatsApp className="size-[18px]" /> Consultar
            </a>
          </div>
        </div>

        <div className="mt-10 md:mt-0">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold">Recién llegados</h2>
            <span className="text-[13px] text-humo">Deslizá</span>
          </div>
          <ul className="tira -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 md:mx-0 md:px-0">
            {recientes.map((p) => (
              <li key={p.id} className="w-[42%] shrink-0 sm:w-[30%] md:w-[31%]">
                <Link to={`/prenda/${p.id}`} className="group relative block overflow-hidden rounded-2xl">
                  <img src={p.foto} alt={p.nombre} className="aspect-[9/16] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pt-12 pb-3 text-white">
                    <p className="text-[13px] font-medium leading-tight">{p.nombre}</p>
                    <Precio prenda={p} chico />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Catalogo */}
      <section id="catalogo" className="mx-auto max-w-6xl scroll-mt-28 px-4 pt-16 sm:px-6 md:pt-24">
        <ul className="tira -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0" aria-label="Categorías">
          {DESTACADOS.map((d) => {
            const activo = categoria === d.id
            return (
              <li key={d.id} className="shrink-0">
                <button type="button" onClick={() => elegirCategoria(d.id)} aria-pressed={activo}
                  className="flex w-[74px] flex-col items-center gap-1.5">
                  <span className={`rounded-full p-[3px] transition-colors ${activo ? 'bg-vino' : 'bg-linea'}`}>
                    <span className="block rounded-full bg-white p-[2px]">
                      <img src={d.foto} alt="" className="size-16 rounded-full object-cover object-[50%_30%]" />
                    </span>
                  </span>
                  <span className={`text-[12px] ${activo ? 'font-semibold text-vino' : 'text-humo'}`}>{d.nombre}</span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-b border-linea pb-4">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{tituloCatalogo}</h2>
            <p className="mt-1 text-sm text-humo">{visibles.length} {visibles.length === 1 ? 'prenda' : 'prendas'}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5" role="group" aria-label="Filtrar por talle">
              {TALLES.filter((t) => prendas.some((p) => t in p.stock)).map((t) => (
                <button key={t} type="button" onClick={() => setTalle(talle === t ? null : t)} aria-pressed={talle === t}
                  className={`h-9 min-w-9 rounded-full border px-3 text-[13px] font-medium transition-colors ${talle === t ? 'border-tinta bg-tinta text-white' : 'border-linea hover:border-tinta'}`}>
                  {t}
                </button>
              ))}
            </div>
            <label className="sr-only" htmlFor="orden">Ordenar</label>
            <select id="orden" value={orden} onChange={(e) => setOrden(e.target.value)}
              className="h-9 rounded-full border border-linea bg-white px-3 text-[13px] font-medium outline-none focus:border-tinta">
              <option value="novedades">Novedades</option>
              <option value="menor">Menor precio</option>
              <option value="mayor">Mayor precio</option>
            </select>
          </div>
        </div>

        {visibles.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-lg font-semibold">No hay prendas en talle {talle} en esta categoría.</p>
            <button type="button" className="boton-borde mt-5" onClick={() => setTalle(null)}>Ver todos los talles</button>
          </div>
        ) : (<>
          <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
            {paginas.visibles.map((p) => (
              <li key={p.id}><TarjetaPrenda prenda={p} /></li>
            ))}
          </ul>
          <Paginas {...paginas} de="prendas" />
        </>)}
      </section>

      {/* Como comprar: es una secuencia real, por eso va numerada. */}
      <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-6">
        <div className="rounded-3xl bg-polvo px-6 py-10 sm:px-10 md:py-14">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Comprá sin venir al local</h2>
          <ol className="mt-9 grid gap-8 md:grid-cols-3">
            {PASOS.map((paso, i) => (
              <li key={paso.titulo} className="flex gap-4">
                <span className="text-5xl leading-none font-extrabold text-vino/25">{i + 1}</span>
                <div>
                  <h3 className="font-semibold">{paso.titulo}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-humo">{paso.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  )
}
