// Listas de a 10. usePaginas corta la lista y <Paginas> dibuja los botones; va
// justo despues de la lista, porque al cambiar de pagina vuelve a su comienzo.
import { useRef, useState } from 'react'

// `clave` es lo que se esta filtrando: cuando cambia, se vuelve a la pagina 1.
// eslint-disable-next-line react-refresh/only-export-components
export function usePaginas(lista, { clave = '', por = 10 } = {}) {
  const [elegida, setElegida] = useState({ clave, pagina: 1 })
  const paginas = Math.max(1, Math.ceil(lista.length / por))
  const pagina = elegida.clave === clave ? Math.min(elegida.pagina, paginas) : 1
  const desde = (pagina - 1) * por
  return { visibles: lista.slice(desde, desde + por), pagina, paginas, desde, total: lista.length, alIr: (n) => setElegida({ clave, pagina: n }) }
}

const FLECHA = 'grid h-11 min-w-11 place-items-center rounded-full border border-tinta px-4 text-[13px] font-semibold transition-colors hover:bg-tinta hover:text-white disabled:pointer-events-none disabled:opacity-30'

export default function Paginas({ visibles, pagina, paginas, desde, total, alIr, de }) {
  const nav = useRef(null)
  if (paginas === 1) return null
  function ir(n) {
    alIr(n)
    const lista = nav.current.previousElementSibling
    if (lista?.getBoundingClientRect().top < 0) lista.scrollIntoView({ block: 'start' })
  }
  return (
    <nav ref={nav} aria-label={`Páginas de ${de}`} className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p className="text-[13px] text-humo" aria-live="polite">{desde + 1} a {desde + visibles.length} de {total} {de}</p>
      <div className="flex items-center gap-2">
        <button type="button" className={FLECHA} disabled={pagina === 1} onClick={() => ir(pagina - 1)}>Anterior</button>
        <span className="min-w-12 text-center text-[13px] font-semibold tabular-nums">{pagina} de {paginas}</span>
        <button type="button" className={FLECHA} disabled={pagina === paginas} onClick={() => ir(pagina + 1)}>Siguiente</button>
      </div>
    </nav>
  )
}
