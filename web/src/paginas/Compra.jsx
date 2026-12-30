import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTienda } from '../estado/tienda.jsx'
import { LOCALIDADES, PROVINCIAS } from '../datos/envios.js'
import { LOCALES } from '../datos/locales.js'
import { costoEnvio, pesos, subtotal } from '../servicios/precios.js'
import Acceso from '../componentes/Acceso.jsx'
import { IconoBanco, IconoTarjeta } from '../componentes/Iconos.jsx'

const formasPago = (descuento) => [
  { id: 'mercadopago', nombre: 'Mercado Pago', detalle: 'Tarjeta de crédito, débito o dinero en cuenta.', icono: IconoTarjeta },
  { id: 'transferencia', nombre: 'Transferencia', detalle: `${descuento}% off en las prendas (no se suma a otras promos). Nos mandás el comprobante por WhatsApp.`, icono: IconoBanco },
  { id: 'combinado', nombre: 'Una parte con cada uno', detalle: 'Elegís cuánto transferís y el resto lo pagás con Mercado Pago.', icono: IconoBanco },
]

function Seccion({ numero, titulo, children }) {
  return (
    <section className="border-b border-linea py-8 first:pt-0">
      <h2 className="flex items-center gap-3 text-xl font-semibold">
        <span className="grid size-8 place-items-center rounded-full bg-tinta text-sm text-white">{numero}</span>
        {titulo}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Opcion({ elegida, onElegir, nombre, children, derecha, name }) {
  return (
    <label className={`flex cursor-pointer gap-3 rounded-2xl border p-4 transition-colors ${elegida ? 'border-tinta bg-polvo/60' : 'border-linea hover:border-neutral-400'}`}>
      <input type="radio" name={name} checked={elegida} onChange={onElegir} className="mt-1 size-4 accent-black" />
      <span className="flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="font-medium">{nombre}</span>
          {derecha && <span className="shrink-0 text-sm font-semibold">{derecha}</span>}
        </span>
        <span className="mt-0.5 block text-[13px] leading-relaxed text-humo">{children}</span>
      </span>
    </label>
  )
}

export default function Compra() {
  const { itemsBolsa, clienta, inicio } = useTienda()

  if (itemsBolsa.length === 0) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <p className="text-3xl font-extrabold tracking-tight">Tu bolsa está vacía</p>
        <p className="mt-2 text-humo">Agregá alguna prenda para finalizar la compra.</p>
        <Link to={inicio} className="boton mt-6">Ver el catálogo</Link>
      </div>
    )
  }
  if (!clienta) {
    return (
      <div className="mx-auto max-w-md px-4 pt-10 sm:px-6 md:pt-16">
        <Acceso titulo="Entrá para terminar la compra" />
        <p className="mt-4 text-center text-sm">Tu bolsa queda guardada.</p>
      </div>
    )
  }
  return <Formulario key={clienta.id} clienta={clienta} />
}

function Formulario({ clienta }) {
  const { itemsBolsa, crearPedido, cuentasDe, envios, ajustes, canal, local, cupon, setCupon, guardarDatos } = useTienda()
  const navegar = useNavigate()
  const [cliente, setCliente] = useState({ nombre: clienta.nombre, telefono: clienta.telefono, dni: clienta.dni, email: clienta.email })
  const [entrega, setEntrega] = useState({
    provincia: 'jujuy', localidad: '', direccion: '', codigoPostal: '', notas: '', ...clienta.direccion,
    envioId: envios[local ? 0 : 1]?.id ?? envios[0].id, localRetiro: local?.id ?? LOCALES[0].id,
  })
  const [pago, setPago] = useState('transferencia')
  const [montoTransferencia, setMontoTransferencia] = useState('')
  const [errores, setErrores] = useState({})

  // Si la Casa Central apago el envio elegido, se pasa al primero disponible.
  const envio = envios.find((e) => e.id === entrega.envioId) ?? envios[0]
  const datosEntrega = { ...entrega, envioId: envio.id }
  const { cuentas, promo } = cuentasDe({ entrega: datosEntrega, pago, montoTransferencia })
  const descuentoTransferencia = Math.round(ajustes.descuentoTransferencia * 100)
  const prendasTotal = subtotal(itemsBolsa)
  const llegaACasa = ['andreani-domicilio', 'correo-argentino'].includes(envio.id)

  const cambiarCliente = (campo) => (e) => setCliente({ ...cliente, [campo]: e.target.value })
  const cambiarEntrega = (campo) => (e) => setEntrega({ ...entrega, [campo]: e.target.value })

  function confirmar(e) {
    e.preventDefault()
    const faltan = {}
    if (cliente.nombre.trim().split(/\s+/).length < 2) faltan.nombre = 'Escribí tu nombre y apellido.'
    if (cliente.telefono.replace(/\D/g, '').length < 10) faltan.telefono = 'Escribí tu WhatsApp con código de área, por ejemplo 388 15 412 3456.'
    if (envio.pideDireccion && cliente.dni.replace(/\D/g, '').length < 7) faltan.dni = 'El DNI lo pide el correo para entregarte el paquete.'
    if (!entrega.localidad.trim()) faltan.localidad = 'Escribí tu localidad.'
    if (envio.pideDireccion && llegaACasa && !entrega.direccion.trim()) faltan.direccion = 'Escribí calle y número.'
    if (envio.pideDireccion && !entrega.codigoPostal.trim()) faltan.codigoPostal = 'Falta el código postal.'
    if (cuentas.error) faltan.pago = cuentas.error
    setErrores(faltan)
    if (Object.keys(faltan).length) {
      document.getElementById(`campo-${Object.keys(faltan)[0]}`)?.focus()
      return
    }
    const r = crearPedido({ cliente, entrega: datosEntrega, pago, montoTransferencia: Number(montoTransferencia) || 0 })
    if (!r.ok) return setErrores({ general: r.error })
    // Quedan guardados para la proxima compra.
    const { provincia, localidad, direccion, codigoPostal, notas } = entrega
    guardarDatos({ dni: cliente.dni, ...(envio.pideDireccion ? { direccion: { provincia, localidad, direccion, codigoPostal, notas } } : {}) })
    navegar(`/pedido/${r.numero}`)
  }

  return (
    <form onSubmit={confirmar} noValidate className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 md:pt-12">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Finalizar compra</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-14">
        <div className="min-w-0">
          <Seccion numero={1} titulo="Tus datos">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo id="nombre" etiqueta="Nombre y apellido" error={errores.nombre} className="sm:col-span-2">
                <input id="campo-nombre" className="campo" autoComplete="name" value={cliente.nombre} onChange={cambiarCliente('nombre')} />
              </Campo>
              <Campo id="telefono" etiqueta="WhatsApp" error={errores.telefono} ayuda="Te avisamos por acá cómo va tu pedido.">
                <input id="campo-telefono" className="campo" type="tel" inputMode="tel" autoComplete="tel" placeholder="388 15 412 3456" value={cliente.telefono} onChange={cambiarCliente('telefono')} />
              </Campo>
              <Campo id="dni" etiqueta={envio.pideDireccion ? 'DNI' : 'DNI (opcional)'} error={errores.dni}>
                <input id="campo-dni" className="campo" inputMode="numeric" value={cliente.dni} onChange={cambiarCliente('dni')} />
              </Campo>
            </div>
          </Seccion>

          <Seccion numero={2} titulo="Entrega">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo id="provincia" etiqueta="Provincia">
                <select id="campo-provincia" className="campo" value={entrega.provincia} onChange={cambiarEntrega('provincia')}>
                  {PROVINCIAS.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                </select>
              </Campo>
              <Campo id="localidad" etiqueta="Localidad" error={errores.localidad}>
                <input id="campo-localidad" className="campo" list="localidades" autoComplete="address-level2" value={entrega.localidad} onChange={cambiarEntrega('localidad')} />
                <datalist id="localidades">{LOCALIDADES[entrega.provincia].map((l) => <option key={l} value={l} />)}</datalist>
              </Campo>
            </div>

            <div className="mt-6 grid gap-3">
              {envios.map((op) => {
                const { costo, gratis, pagaAlRetirar } = costoEnvio(op, entrega.provincia, prendasTotal)
                const precio = pagaAlRetirar ? 'Pagás al retirar' : gratis ? 'Gratis' : costo === 0 ? 'Sin cargo' : pesos(costo)
                return (
                  <Opcion key={op.id} name="envio" elegida={envio.id === op.id} onElegir={() => setEntrega({ ...entrega, envioId: op.id })}
                    nombre={op.nombre} derecha={precio}>
                    {op.detalle} {op.plazo}.
                  </Opcion>
                )
              })}
            </div>

            {envio.id === 'retiro' && (
              <Campo id="localRetiro" etiqueta="¿Por qué local pasás?" className="mt-6 max-w-sm animate-entrar">
                <select id="campo-localRetiro" className="campo" value={entrega.localRetiro} onChange={cambiarEntrega('localRetiro')}>
                  {LOCALES.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
                </select>
              </Campo>
            )}

            {envio.pideDireccion && (
              <div className="mt-6 grid animate-entrar gap-4 sm:grid-cols-[1fr_160px]">
                <Campo id="direccion" error={errores.direccion}
                  etiqueta={llegaACasa ? 'Calle y número' : 'Dirección (opcional)'}
                  ayuda={llegaACasa ? null : 'Con tu dirección te asignamos la sucursal o terminal más cercana.'}>
                  <input id="campo-direccion" className="campo" autoComplete="street-address" value={entrega.direccion} onChange={cambiarEntrega('direccion')} />
                </Campo>
                <Campo id="codigoPostal" etiqueta="Código postal" error={errores.codigoPostal}>
                  <input id="campo-codigoPostal" className="campo" inputMode="numeric" autoComplete="postal-code" value={entrega.codigoPostal} onChange={cambiarEntrega('codigoPostal')} />
                </Campo>
                <Campo id="notas" etiqueta="Indicaciones para la entrega (opcional)" className="sm:col-span-2">
                  <input id="campo-notas" className="campo" placeholder="Depto, timbre, entre calles" value={entrega.notas} onChange={cambiarEntrega('notas')} />
                </Campo>
              </div>
            )}
          </Seccion>

          <Seccion numero={3} titulo="Pago">
            <div className="grid gap-3">
              {formasPago(descuentoTransferencia).map((f) => (
                <Opcion key={f.id} name="pago" elegida={pago === f.id} onElegir={() => setPago(f.id)} nombre={f.nombre}
                  derecha={f.id === 'transferencia' ? `−${descuentoTransferencia}%` : null}>
                  {f.detalle}
                </Opcion>
              ))}
            </div>
            {pago === 'combinado' && (
              <div className="mt-5 animate-entrar rounded-2xl bg-polvo p-4">
                <Campo id="pago" etiqueta="¿Cuánto vas a pagar por transferencia?" error={errores.pago}>
                  <div className="relative">
                    <span className="absolute top-1/2 left-4 -translate-y-1/2 text-humo">$</span>
                    <input id="campo-pago" className="campo pl-8" inputMode="numeric" placeholder="50.000"
                      value={montoTransferencia ? Number(montoTransferencia).toLocaleString('es-AR') : ''}
                      onChange={(e) => setMontoTransferencia(e.target.value.replace(/\D/g, ''))} />
                  </div>
                </Campo>
                {!cuentas.error && (
                  <p className="mt-3 text-sm">
                    Transferís <strong>{pesos(cuentas.partes.transferencia)}</strong> y pagás <strong>{pesos(cuentas.partes.mercadoPago)}</strong> con Mercado Pago.
                  </p>
                )}
              </div>
            )}
          </Seccion>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl border border-linea p-5">
            <h2 className="font-semibold">Tu pedido{local && ` en ${local.corto}`}</h2>
            <ul className="mt-4 space-y-3">
              {itemsBolsa.map((i) => (
                <li key={i.prendaId + i.talle} className="flex gap-3 text-sm">
                  <img src={i.prenda.foto} alt="" className="h-16 w-12 rounded-md object-cover object-[50%_35%]" />
                  <div className="flex-1">
                    <p className="font-medium">{i.prenda.nombre}</p>
                    <p className="text-[13px] text-humo">Talle {i.talle}{i.cantidad > 1 ? `, ${i.cantidad} unidades` : ''}</p>
                  </div>
                  <p className="font-medium">{pesos(i.precio * i.cantidad)}</p>
                </li>
              ))}
            </ul>
            <label className="mt-5 block border-t border-linea pt-4"><span className="etiqueta-campo">Cupón de descuento</span>
              <input className="campo uppercase" value={cupon} onChange={(e) => setCupon(e.target.value)} />
            </label>
            {cupon.trim() && promo?.codigo?.toUpperCase() !== cupon.trim().toUpperCase() && <p className="mt-1.5 text-[13px]">Ese cupón no vale para esta compra, o hay una promo mejor.</p>}
            <dl className="mt-4 space-y-2 text-sm">
              <Fila nombre="Prendas" valor={pesos(cuentas.prendas)} />
              {cuentas.descuento > 0 && <Fila nombre={cuentas.motivoDescuento === 'promo' ? promo.nombre : 'Descuento transferencia'} valor={`−${pesos(cuentas.descuento)}`} clase="text-vino" />}
              <Fila nombre={`Envío (${envio.nombre})`} valor={envio.pagaAlRetirar ? 'Al retirar' : cuentas.envio === 0 ? 'Gratis' : pesos(cuentas.envio)} />
            </dl>
            <div className="mt-4 flex items-baseline justify-between border-t border-linea pt-4">
              <span className="font-semibold">Total</span>
              <span className="text-2xl font-extrabold tracking-tight">{pesos(cuentas.total)}</span>
            </div>
            {envio.gratisDesde && prendasTotal < envio.gratisDesde && (
              <p className="mt-2 text-[13px] text-humo">Sumando {pesos(envio.gratisDesde - prendasTotal)} más, el envío es gratis.</p>
            )}
            {errores.general && <p className="mt-4 rounded-xl bg-white p-3 text-sm font-medium text-[#b3001b]" role="alert">{errores.general}</p>}
            <button type="submit" className="boton mt-5 w-full py-4 text-[15px]" disabled={canal === 'mayorista' && itemsBolsa.reduce((s, i) => s + i.cantidad, 0) < ajustes.minimoMayorista}>
              {pago === 'mercadopago' ? 'Ir a pagar con Mercado Pago' : 'Confirmar pedido'}
            </button>
            <p className="mt-3 text-center text-[12px] text-humo">Al confirmar, las prendas quedan reservadas para vos.</p>
          </div>
        </aside>
      </div>
    </form>
  )
}

function Campo({ id, etiqueta, error, ayuda, className = '', children }) {
  return (
    <div className={className}>
      <label htmlFor={`campo-${id}`} className="etiqueta-campo">{etiqueta}</label>
      {children}
      {error ? <p className="mt-1.5 text-[13px] font-medium text-labial">{error}</p>
        : ayuda ? <p className="mt-1.5 text-[12px] text-humo">{ayuda}</p> : null}
    </div>
  )
}

function Fila({ nombre, valor, clase = '' }) {
  return (
    <div className={`flex justify-between gap-4 ${clase}`}>
      <dt className="text-humo">{nombre}</dt>
      <dd className="font-medium">{valor}</dd>
    </div>
  )
}
