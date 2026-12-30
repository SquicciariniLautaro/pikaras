import { useState } from 'react'
import { CATEGORIAS } from '../../datos/negocio.js'
import { UBICACIONES, ubicacion } from '../../datos/locales.js'
import { diaYHora } from '../../servicios/fechas.js'
import { valorDelStock } from '../../servicios/finanzas.js'
import { pesos } from '../../servicios/precios.js'
import { buscarPrenda, contar, guardarPrenda, ingresarMercaderia } from '../../servicios/reglas.js'
import { achicarFoto, sacarGiro, urlFoto } from '../../componentes/foto.js'
import Giro360 from '../../componentes/Giro360.jsx'
import { avisar } from '../avisos.js'
import Paginas, { usePaginas } from '../../componentes/Paginas.jsx'
import { useSistema } from '../sesion.jsx'
import TablaStock from '../TablaStock.jsx'
import { Caja, Campo, Lugar, MiniPrenda, Modal, Monto, Opciones, Titulo } from '../ui.jsx'

export default function Stock() {
  const { base } = useSistema()
  const [ventana, setVentana] = useState(null)
  const cerrar = () => setVentana(null)
  const movimientos = usePaginas(base.movimientos)

  return (
    <>
      <Titulo detalle="Tocá cualquier número para corregirlo. Lo que dice “ap.” está apartado para un pedido."
        derecha={<div className="flex flex-wrap gap-2">
          <button type="button" className="boton-borde" onClick={() => setVentana({ tipo: 'prenda' })}>Prenda nueva</button>
          <button type="button" className="boton" onClick={() => setVentana({ tipo: 'ingreso' })}>Ingresar mercadería</button>
        </div>}>
        Stock
      </Titulo>

      <dl className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {valorDelStock(base).map((u) => (
          <div key={u.id} className="rounded-2xl border border-linea bg-white p-4">
            <dt className="text-sm"><Lugar id={u.id} /></dt>
            <dd className="mt-1 text-xl font-extrabold tracking-tight">{u.unidades} prendas</dd>
            <dd className="text-[13px] text-humo">{pesos(u.costo)} a costo</dd>
          </div>
        ))}
      </dl>

      {base.alertas.map((a) => (
        <p key={a.id} className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-100 px-4 py-3 text-sm text-vino">
          <span>En {ubicacion(a.ubicacionId).nombre} no encontraron {buscarPrenda(base, a.prendaId).nombre} talle {a.talle}. Hay que contar de nuevo.</span>
          <button type="button" className="font-semibold underline underline-offset-4"
            onClick={() => setVentana({ tipo: 'contar', prenda: buscarPrenda(base, a.prendaId), talle: a.talle, ubicacionId: a.ubicacionId, disponible: base.stock[a.ubicacionId][a.prendaId][a.talle].disponible })}>Contar</button>
        </p>
      ))}

      <TablaStock alContar={(x) => setVentana({ tipo: 'contar', ...x })}
        acciones={(p) => <button type="button" className="shrink-0 text-[13px] underline underline-offset-4" onClick={() => setVentana({ tipo: 'prenda', prenda: p })}>Editar</button>} />

      <Caja titulo="Últimos movimientos" detalle="Todo lo que entra y sale queda anotado, con quién lo hizo. No se puede borrar." className="mt-6">
        <ul className="divide-y divide-linea text-sm">
          {movimientos.visibles.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 py-2.5">
              <span>{buscarPrenda(base, m.prendaId).nombre}, talle {m.talle}<span className="block text-[13px] text-humo"><Lugar id={m.ubicacionId} />, {m.motivo} {m.ref && `(${m.ref})`}</span></span>
              <span className="text-right text-[13px] text-humo"><strong className="text-sm text-tinta">{(m.disponible || m.apartado) > 0 ? '+' : ''}{m.disponible || m.apartado}</strong><br />{m.quien}, {diaYHora(m.fecha)}</span>
            </li>
          ))}
        </ul>
        <Paginas {...movimientos} de="movimientos" />
      </Caja>

      {ventana?.tipo === 'contar' && <Contar {...ventana} alCerrar={cerrar} />}
      {ventana?.tipo === 'ingreso' && <Ingreso alCerrar={cerrar} />}
      {ventana?.tipo === 'prenda' && <EditarPrenda prenda={ventana.prenda} alCerrar={cerrar} />}
    </>
  )
}

function Contar({ prenda, talle, ubicacionId, disponible, alCerrar }) {
  const { ejecutar } = useSistema()
  const [real, setReal] = useState(String(disponible))
  const [motivo, setMotivo] = useState('Conteo')
  function guardar(e) {
    e.preventDefault()
    const r = ejecutar(contar, { ubicacionId, prendaId: prenda.id, talle, real: real === '' ? NaN : Number(real), motivo }, (x) => (x.diferencia ? `Corregido (${x.diferencia > 0 ? '+' : ''}${x.diferencia}).` : 'Estaba bien contado.'))
    if (r.ok) alCerrar()
  }
  return (
    <Modal titulo="Corregir stock" alCerrar={alCerrar}>
      <form onSubmit={guardar} className="space-y-4">
        <MiniPrenda prenda={prenda}>Talle {talle}, <Lugar id={ubicacionId} /></MiniPrenda>
        <Campo etiqueta="¿Cuántas hay de verdad?" ayuda={`El sistema dice ${disponible}, sin contar las apartadas.`}><input className="campo" type="number" min="0" value={real} onChange={(e) => setReal(e.target.value)} /></Campo>
        <Campo etiqueta="Motivo"><select className="campo" value={motivo} onChange={(e) => setMotivo(e.target.value)}>{['Conteo', 'Fallada', 'Se perdió', 'Error de carga'].map((m) => <option key={m}>{m}</option>)}</select></Campo>
        <button type="submit" className="boton w-full">Guardar</button>
      </form>
    </Modal>
  )
}

function Ingreso({ alCerrar }) {
  const { base, ejecutar } = useSistema()
  const [prendaId, setPrendaId] = useState(base.prendas[0].id)
  const [ubicacionId, setUbicacionId] = useState('deposito')
  const [cantidades, setCantidades] = useState({})
  const prenda = buscarPrenda(base, prendaId)
  const [costo, setCosto] = useState(prenda.costo)
  function guardar(e) {
    e.preventDefault()
    const numeros = Object.fromEntries(Object.entries(cantidades).map(([t, n]) => [t, Number(n) || 0]))
    const r = ejecutar(ingresarMercaderia, { prendaId, ubicacionId, cantidades: numeros, costo: Number(costo) }, (x) => `Entraron ${x.entran}. Costo promedio: ${pesos(x.costo)}.`)
    if (r.ok) alCerrar()
  }
  return (
    <Modal titulo="Ingresar mercadería" alCerrar={alCerrar}>
      <form onSubmit={guardar} className="space-y-4">
        <Campo etiqueta="Prenda">
          <select className="campo" value={prendaId} onChange={(e) => { setPrendaId(e.target.value); setCantidades({}); setCosto(buscarPrenda(base, e.target.value).costo) }}>
            {base.prendas.map((p) => <option key={p.id} value={p.id}>{p.nombre} ({p.color.nombre})</option>)}
          </select>
        </Campo>
        <Campo etiqueta="¿A dónde entra?"><select className="campo" value={ubicacionId} onChange={(e) => setUbicacionId(e.target.value)}>{UBICACIONES.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select></Campo>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {prenda.talles.map((t) => <Campo key={t} etiqueta={`Talle ${t}`}><input className="campo text-center" type="number" min="0" placeholder="0" value={cantidades[t] ?? ''} onChange={(e) => setCantidades({ ...cantidades, [t]: e.target.value })} /></Campo>)}
        </div>
        <Campo etiqueta="Costo por unidad" ayuda="Si cambió, el sistema promedia con lo que ya había."><Monto valor={costo} alCambiar={setCosto} /></Campo>
        <button type="submit" className="boton w-full">Ingresar</button>
      </form>
    </Modal>
  )
}

const TALLES = ['XS', 'S', 'M', 'L', 'XL', 'Único']

function EditarPrenda({ prenda, alCerrar }) {
  const { ejecutar } = useSistema()
  const [d, setD] = useState(prenda ?? { nombre: '', categoria: 'vestidos', costo: '', precioMayorista: '', precio: '', color: { nombre: '', hex: '#151515' }, descripcion: '', talles: [], foto: '' })
  const poner = (campo) => (v) => setD({ ...d, [campo]: v?.target ? v.target.value : v })
  const margen = (precio) => (d.costo > 0 && precio > 0 ? `Ganás ${pesos(precio - d.costo)} (${Math.round(((precio - d.costo) / d.costo) * 100)}% sobre el costo)` : null)

  async function elegirFoto(e) {
    const archivo = e.target.files[0]
    if (!archivo) return
    try {
      setD({ ...d, foto: await achicarFoto(archivo) })
    } catch {
      avisar('No se pudo leer esa foto. Probá con una JPG o PNG.', 'error')
    }
  }
  const [leyendo, setLeyendo] = useState(false)
  async function elegirVideo(e) {
    const archivo = e.target.files[0]
    e.target.value = ''
    if (!archivo) return
    setLeyendo(true)
    try {
      const giro = await sacarGiro(archivo)
      setD((antes) => ({ ...antes, giro }))
    } catch {
      avisar('No se pudo leer ese video. Mandátelo por WhatsApp y probá con ese.', 'error')
    }
    setLeyendo(false)
  }
  function guardar(e) {
    e.preventDefault()
    const limpia = { ...d, nombre: d.nombre.trim(), color: { ...d.color, nombre: d.color.nombre.trim() || 'Sin color' }, talles: TALLES.filter((t) => d.talles.includes(t)) }
    const r = ejecutar(guardarPrenda, { prenda: limpia }, prenda ? 'Cambios guardados. Ya se ven en la tienda.' : 'Prenda creada. Ahora ingresá la mercadería.')
    if (r.ok) alCerrar()
  }
  return (
    <Modal titulo={prenda ? `Editar ${prenda.nombre}` : 'Prenda nueva'} alCerrar={alCerrar}>
      <form onSubmit={guardar} className="space-y-4">
        <div className="flex items-center gap-4">
          {d.foto ? <img src={urlFoto(d.foto)} alt="" className="h-28 w-20 rounded-xl object-cover" /> : <span className="grid h-28 w-20 place-items-center rounded-xl bg-polvo text-[12px] text-humo">Sin foto</span>}
          <label className="boton-borde cursor-pointer focus-within:ring-2">{d.foto ? 'Cambiar foto' : 'Elegir foto'}<input type="file" accept="image/*" className="sr-only" onChange={elegirFoto} /></label>
        </div>
        <div className="rounded-2xl bg-polvo p-4">
          <p className="text-sm font-semibold">Que se pueda girar</p>
          <p className="mt-0.5 text-[13px] text-humo">Filmá la prenda dando una vuelta entera, despacio y con el teléfono quieto. De ahí salen las fotos para girarla en la tienda.</p>
          {d.giro && <div className="relative mt-3 h-64 overflow-hidden rounded-xl bg-white"><Giro360 fotos={d.giro} nombre={d.nombre || 'la prenda'} /></div>}
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <label className={`boton-borde cursor-pointer focus-within:ring-2 ${leyendo ? 'pointer-events-none opacity-50' : ''}`}>{leyendo ? 'Leyendo el video…' : d.giro ? 'Cambiar video' : 'Elegir video'}<input type="file" accept="video/*" className="sr-only" disabled={leyendo} onChange={elegirVideo} /></label>
            {d.giro && <button type="button" className="text-[13px] underline underline-offset-4" onClick={() => setD({ ...d, giro: null })}>Quitar</button>}
          </div>
        </div>
        <Campo etiqueta="Nombre"><input className="campo" value={d.nombre} onChange={poner('nombre')} /></Campo>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Categoría"><select className="campo" value={d.categoria} onChange={poner('categoria')}>{CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Campo>
          <Campo etiqueta="Color">
            <span className="flex gap-2">
              <input className="campo" value={d.color.nombre} onChange={(e) => setD({ ...d, color: { ...d.color, nombre: e.target.value } })} />
              <input type="color" className="h-12 w-14 shrink-0 rounded-xl border border-linea bg-white p-1" aria-label="Muestra del color" value={d.color.hex} onChange={(e) => setD({ ...d, color: { ...d.color, hex: e.target.value } })} />
            </span>
          </Campo>
        </div>
        {prenda ? <p className="text-[13px] text-humo">Talles: {prenda.talles.join(', ')}</p> : (
          <div>
            <p className="etiqueta-campo">Talles</p>
            <div className="flex flex-wrap gap-1.5">
              {TALLES.map((t) => {
                const puesto = d.talles.includes(t)
                return <button key={t} type="button" aria-pressed={puesto} onClick={() => setD({ ...d, talles: puesto ? d.talles.filter((x) => x !== t) : [...d.talles, t] })} className={`min-h-10 rounded-full border px-4 text-[13px] font-medium ${puesto ? 'border-tinta bg-tinta text-white' : 'border-linea hover:border-tinta'}`}>{t}</button>
              })}
            </div>
          </div>
        )}
        <Campo etiqueta="Costo" ayuda="Solo se ve en la Casa Central."><Monto valor={d.costo} alCambiar={poner('costo')} /></Campo>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Precio mayorista" ayuda={margen(d.precioMayorista)}><Monto valor={d.precioMayorista} alCambiar={poner('precioMayorista')} /></Campo>
          <Campo etiqueta="Precio minorista" ayuda={margen(d.precio)}><Monto valor={d.precio} alCambiar={poner('precio')} /></Campo>
        </div>
        <Campo etiqueta="Descripción para la tienda"><textarea className="campo" rows="3" value={d.descripcion} onChange={poner('descripcion')} /></Campo>
        {prenda && <div><p className="etiqueta-campo">¿Se marca como nueva?</p><Opciones etiqueta="Nueva" valor={d.nuevo ? 'si' : 'no'} alCambiar={(v) => setD({ ...d, nuevo: v === 'si' })} opciones={[{ id: 'si', nombre: 'Sí' }, { id: 'no', nombre: 'No' }]} /></div>}
        <button type="submit" className="boton w-full" disabled={leyendo}>Guardar</button>
      </form>
    </Modal>
  )
}
