// La foto de la prenda y, si las tiene, sus otras vistas: el giro sacado de un
// video de la prenda real y el modelo 3D.
import { lazy, Suspense, useState } from 'react'
import Giro360 from './Giro360.jsx'

const Modelo3D = lazy(() => import('./Modelo3D.jsx'))

export default function VistaPrenda({ prenda }) {
  const [vista, setVista] = useState('foto')
  const vistas = [['foto', 'Foto'], prenda.giro && ['giro', 'Girarla'], prenda.modelo3d && ['3d', 'Ver en 3D']].filter(Boolean)
  return (
    <div className="-mx-4 sm:mx-0">
      {vistas.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-2 px-4 sm:px-0" role="group" aria-label="Cómo ver la prenda">
          {vistas.map(([id, nombre]) => (
            <button key={id} type="button" aria-pressed={vista === id} onClick={() => setVista(id)}
              className={`min-h-11 rounded-full border border-tinta px-5 text-sm font-semibold ${vista === id ? 'bg-tinta text-white' : 'hover:bg-black/10'}`}>{nombre}</button>
          ))}
        </div>
      )}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-gradient-to-b from-white to-[#f3dfe9] sm:rounded-3xl md:aspect-[9/14] md:max-h-[calc(100vh-8rem)]">
        {vista === 'foto' && <img src={prenda.foto} alt={`${prenda.nombre}, ${prenda.color.nombre}`} className="size-full object-cover object-[50%_30%]" />}
        {vista === 'giro' && <Giro360 fotos={prenda.giro} nombre={prenda.nombre} />}
        {vista === '3d' && <Suspense fallback={<p className="grid h-full place-items-center text-sm" role="status">Preparando el 3D…</p>}><Modelo3D prenda={prenda} /></Suspense>}
      </div>
      {vista !== 'foto' && <p className="mt-3 px-4 text-[13px] sm:px-0">Arrastrá de costado para girarla.{vista === '3d' && ' Es un modelo de muestra: se parece a la prenda, pero no es una copia exacta.'}</p>}
    </div>
  )
}
