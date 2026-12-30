import { useState } from 'react'
import { Link } from 'react-router'
import { useTienda } from '../estado/tienda.jsx'
import { PROVINCIAS } from '../datos/envios.js'
import { ESTADOS } from '../datos/pedidos.js'
import { urlFoto } from '../componentes/foto.js'
import { errorDeClave } from '../servicios/claves.js'
import { cuando } from '../servicios/fechas.js'
import { pesos } from '../servicios/precios.js'
import Acceso from '../componentes/Acceso.jsx'
import Clave from '../componentes/Clave.jsx'
import Paginas, { usePaginas } from '../componentes/Paginas.jsx'
import Seguimiento from '../componentes/Seguimiento.jsx'
import TarjetaPrenda from '../componentes/TarjetaPrenda.jsx'

const PESTANAS = [['pedidos', 'Mis pedidos'], ['favoritos', 'Favoritos'], ['datos', 'Mis datos'], ['clave', 'Contraseña']]

export default function Cuenta() {
  const { clienta, salir } = useTienda()
  const [pestana, setPestana] = useState('pedidos')
  if (!clienta) return <div className="mx-auto max-w-md px-4 pt-10 sm:px-6 md:pt-16"><Acceso /></div>

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 md:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Hola, {clienta.nombre.split(' ')[0]}</h1>
        <button type="button" onClick={salir} className="text-sm font-medium underline underline-offset-4">Cerrar sesión</button>
      </div>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Secciones de la cuenta">
        {PESTANAS.map(([id, nombre]) => (
          <button key={id} type="button" onClick={() => setPestana(id)} aria-pressed={pestana === id}
            className={`min-h-11 rounded-full border border-tinta px-5 text-sm font-semibold ${pestana === id ? 'bg-tinta text-white' : 'hover:bg-black/10'}`}>{nombre}</button>
        ))}
      </div>
      <div className="mt-6">
        {pestana === 'pedidos' && <MisPedidos />}
        {pestana === 'favoritos' && <Favoritos />}
        {pestana === 'datos' && <MisDatos key={clienta.id} />}
        {pestana === 'clave' && <CambiarClave />}
      </div>
    </div>
  )
}

function MisPedidos() {
  const { pedidos, clienta, todosLosEnvios, inicio } = useTienda()
  const mios = pedidos.filter((p) => p.clientaId === clienta.id)
  const [abierto, setAbierto] = useState(mios[0]?.numero)
  const paginas = usePaginas(mios)
  if (!mios.length) {
    return <div className="rounded-3xl bg-white p-8 text-center"><p className="text-xl font-extrabold">Todavía no compraste nada</p><Link to={inicio} className="boton mt-5">Ver el catálogo</Link></div>
  }
  return (<>
    <ul className="space-y-3">
      {paginas.visibles.map((p) => (
        <li key={p.numero} className="rounded-3xl bg-white">
          <button type="button" onClick={() => setAbierto(abierto === p.numero ? null : p.numero)} aria-expanded={abierto === p.numero} className="flex w-full flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded-3xl p-5 text-left">
            <span className="flex items-center gap-3">
              <img src={urlFoto(p.items[0].foto)} alt="" className="h-16 w-12 rounded-lg object-cover object-[50%_35%]" />
              <span><span className="font-semibold">{p.numero}</span><span className="block text-[13px] text-humo">{cuando(p.fecha)}, {pesos(p.cuentas.total)}</span></span>
            </span>
            <span className={`rounded-full px-3 py-1 text-[12px] font-medium ${ESTADOS[p.estado].color}`}>{ESTADOS[p.estado].nombre.replace(', a preparar', '')}</span>
          </button>
          {abierto === p.numero && (
            <div className="grid animate-entrar gap-6 border-t border-linea p-5 md:grid-cols-2">
              <Seguimiento pedido={p} envio={todosLosEnvios.find((e) => e.id === p.entrega.envioId)} />
              <div>
                <ul className="space-y-1.5 text-sm">{p.items.map((i) => <li key={i.prendaId + i.talle} className="flex justify-between gap-3"><span>{i.cantidad} x {i.nombre}, talle {i.talle}</span><span>{pesos(i.precio * i.cantidad)}</span></li>)}</ul>
                <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                  <Link to={`/pedido/${p.numero}`} className="underline underline-offset-4">Ver el pedido</Link>
                  {p.estado !== 'cancelado' && !p.arrepentimiento && <Link to={`/arrepentimiento?pedido=${p.numero}`} className="font-normal text-humo underline underline-offset-4">Quiero devolverlo</Link>}
                </p>
                {p.arrepentimiento && p.estado !== 'cancelado' && <p className="mt-3 text-sm">Pediste devolverlo ({p.arrepentimiento.codigo}). Te escribimos por WhatsApp.</p>}
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
    <Paginas {...paginas} de="pedidos" />
  </>)
}

function Favoritos() {
  const { clienta, prendas } = useTienda()
  const lista = prendas.filter((p) => clienta.favoritos.includes(p.id))
  if (!lista.length) return <p className="rounded-3xl bg-white p-8 text-center text-sm text-humo">Tocá el corazón de una prenda para guardarla acá.</p>
  return <ul className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-4">{lista.map((p) => <li key={p.id}><TarjetaPrenda prenda={p} /></li>)}</ul>
}

function Aviso({ r }) {
  return <p role="status" className={`min-h-5 text-sm font-medium ${r?.ok ? 'text-emerald-800' : 'text-[#b3001b]'}`}>{r && (r.ok ? r.texto : r.error)}</p>
}

function MisDatos() {
  const { clienta, guardarDatos } = useTienda()
  const [d, setD] = useState({ nombre: clienta.nombre, telefono: clienta.telefono, dni: clienta.dni })
  const [dir, setDir] = useState(clienta.direccion ?? { provincia: 'jujuy', localidad: '', direccion: '', codigoPostal: '', notas: '' })
  const [r, setR] = useState(null)
  function guardar(e) {
    e.preventDefault()
    if (d.nombre.trim().split(/\s+/).length < 2) return setR({ error: 'Escribí tu nombre y apellido.' })
    if (d.telefono.replace(/\D/g, '').length < 10) return setR({ error: 'Escribí tu WhatsApp con código de área.' })
    setR({ ...guardarDatos({ ...d, direccion: dir }), texto: 'Guardado.' })
  }
  const campo = (etiqueta, valor, alCambiar, extra) => <label className="block min-w-0"><span className="etiqueta-campo">{etiqueta}</span><input className="campo" value={valor} onChange={(e) => alCambiar(e.target.value)} {...extra} /></label>
  return (
    <form onSubmit={guardar} className="space-y-4 rounded-3xl bg-white p-6 sm:p-8">
      <p className="text-sm text-humo">Tu correo es <strong className="text-tinta">{clienta.email}</strong></p>
      <div className="grid gap-4 sm:grid-cols-3">
        {campo('Nombre y apellido', d.nombre, (nombre) => setD({ ...d, nombre }), { autoComplete: 'name' })}
        {campo('WhatsApp', d.telefono, (telefono) => setD({ ...d, telefono }), { type: 'tel' })}
        {campo('DNI', d.dni, (dni) => setD({ ...d, dni }), { inputMode: 'numeric' })}
      </div>
      <h2 className="pt-2 font-semibold">Dirección de envío</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="etiqueta-campo">Provincia</span><select className="campo" value={dir.provincia} onChange={(e) => setDir({ ...dir, provincia: e.target.value })}>{PROVINCIAS.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>
        {campo('Localidad', dir.localidad, (localidad) => setDir({ ...dir, localidad }))}
        {campo('Calle y número', dir.direccion, (direccion) => setDir({ ...dir, direccion }), { autoComplete: 'street-address' })}
        {campo('Código postal', dir.codigoPostal, (codigoPostal) => setDir({ ...dir, codigoPostal }), { inputMode: 'numeric' })}
      </div>
      <Aviso r={r} />
      <button type="submit" className="boton">Guardar</button>
    </form>
  )
}

function CambiarClave() {
  const { cambiarMiClave } = useTienda()
  const [d, setD] = useState({ actual: '', nueva: '', repetida: '' })
  const [r, setR] = useState(null)
  async function guardar(e) {
    e.preventDefault()
    const mala = errorDeClave(d.nueva) ?? (d.nueva !== d.repetida ? 'Las dos contraseñas nuevas no son iguales.' : null)
    if (mala) return setR({ error: mala })
    const res = await cambiarMiClave(d.actual, d.nueva)
    setR({ ...res, texto: 'Listo, ya cambiaste tu contraseña.' })
    if (res.ok) setD({ actual: '', nueva: '', repetida: '' })
  }
  return (
    <form onSubmit={guardar} className="max-w-md space-y-4 rounded-3xl bg-white p-6 sm:p-8">
      <Clave etiqueta="Contraseña actual" valor={d.actual} alCambiar={(actual) => setD({ ...d, actual })} />
      <Clave etiqueta="Contraseña nueva" nueva valor={d.nueva} alCambiar={(nueva) => setD({ ...d, nueva })} ayuda="Al menos 8 caracteres, con una letra y un número." />
      <Clave etiqueta="Repetí la nueva" nueva valor={d.repetida} alCambiar={(repetida) => setD({ ...d, repetida })} />
      <Aviso r={r} />
      <button type="submit" className="boton w-full">Cambiar contraseña</button>
    </form>
  )
}
