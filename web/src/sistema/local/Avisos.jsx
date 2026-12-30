// Todo lo que este local tiene que hacer con los demas: mandar, recibir, entregar
// y separar para la tienda online.
import { useState } from 'react'
import { MEDIOS, UBICACIONES, ubicacion } from '../../datos/locales.js'
import { pesos, telefonoWhatsApp } from '../../servicios/precios.js'
import { cuando } from '../../servicios/fechas.js'
import {
  avanzarPedido, buscarPrenda, cancelarPedidoLocal, entregarPedidoLocal, enviarTraslado, existencia, mandarPedidoLocal,
  noSeEncontro, pedirAOtro, recibirPedidoLocal, separarPedido,
} from '../../servicios/reglas.js'
import { IconoWhatsApp } from '../../componentes/Iconos.jsx'
import { pendientesDelLocal } from '../pendientes.js'
import Paginas, { usePaginas } from '../../componentes/Paginas.jsx'
import { useSistema } from '../sesion.jsx'
import RecibirTraslado from '../RecibirTraslado.jsx'
import { Lugar, MiniPrenda, Titulo, Vacio } from '../ui.jsx'

function Grupo({ titulo, detalle, children }) {
  const paginas = usePaginas(children)
  if (!children.length) return null
  return (
    <section className="mb-8">
      <h2 className="font-semibold">{titulo} <span className="text-humo">({children.length})</span></h2>
      <p className="mb-3 text-[13px] text-humo">{detalle}</p>
      <ul className="grid gap-3 lg:grid-cols-2">{paginas.visibles}</ul>
      <Paginas {...paginas} de="avisos" />
    </section>
  )
}

function Tarjeta({ children }) {
  return <li className="flex flex-col gap-4 rounded-2xl border border-linea bg-white p-4">{children}</li>
}

export default function Avisos() {
  const { base, localId, ejecutar } = useSistema()
  const p = pendientesDelLocal(base, localId)
  const nada = p.total === 0 && p.esperando.length === 0
  const prenda = (x) => buscarPrenda(base, x.prendaId)

  return (
    <>
      <Titulo detalle="Las prendas que te piden, las que te mandan y las que la clienta viene a buscar.">Entre locales</Titulo>
      {nada && <Vacio>No hay nada pendiente con los otros locales.</Vacio>}

      <Grupo titulo="Te piden una prenda" detalle="Ya está apartada de tu stock. Buscala y mandala.">
        {p.paraMandar.map((x) => (
          <Tarjeta key={x.numero}>
            <MiniPrenda prenda={prenda(x)}>Talle {x.talle}, {x.numero}, {cuando(x.fecha)}<br />La pide <Lugar id={x.local} /> para {x.clienta.nombre}</MiniPrenda>
            {x.entrega === 'retira' ? <EntregarConCodigo pedido={x} /> : (
              <div className="flex flex-wrap gap-2">
                <button type="button" className="boton flex-1 px-4" onClick={() => ejecutar(mandarPedidoLocal, { numero: x.numero }, `En camino a ${ubicacion(x.local).corto}.`)}>La tengo, la mando</button>
                <button type="button" className="boton-borde px-4" onClick={() => ejecutar(noSeEncontro, { numero: x.numero }, 'Avisamos al local y a la Casa Central.')}>No la encuentro</button>
              </div>
            )}
          </Tarjeta>
        ))}
      </Grupo>

      <Grupo titulo="No la encontraron" detalle="El otro local no la tenía. Pedila a otro o cancelá y devolvé la plata.">
        {p.sinEncontrar.map((x) => <SinEncontrar key={x.numero} pedido={x} prenda={prenda(x)} />)}
      </Grupo>

      <Grupo titulo="Llegaron, para entregar" detalle="Avisale a la clienta y entregala.">
        {p.paraEntregar.map((x) => <ParaEntregar key={x.numero} pedido={x} prenda={prenda(x)} />)}
      </Grupo>

      <Grupo titulo="Vienen en camino" detalle="Cuando tengas la prenda en la mano, marcala recibida.">
        {p.porRecibir.map((x) => (
          <Tarjeta key={x.numero}>
            <MiniPrenda prenda={prenda(x)}>Talle {x.talle}, {x.numero}<br />La manda <Lugar id={x.origen} /> para {x.clienta.nombre}</MiniPrenda>
            <button type="button" className="boton" onClick={() => ejecutar(recibirPedidoLocal, { numero: x.numero }, 'Recibida. Ya le podés avisar a la clienta.')}>Me llegó</button>
          </Tarjeta>
        ))}
      </Grupo>

      <Grupo titulo="Mercadería por recibir" detalle="La reparte la Casa Central. Contá antes de confirmar.">
        {p.trasladosRecibir.map((t) => <Tarjeta key={t.numero}><RecibirTraslado traslado={t} /></Tarjeta>)}
      </Grupo>

      <Grupo titulo="Mercadería para mandar" detalle="La Casa Central pidió repartir esto.">
        {p.trasladosMandar.map((t) => (
          <Tarjeta key={t.numero}>
            <div className="text-sm">
              <p className="font-semibold">{t.numero}, para <Lugar id={t.hasta} /></p>
              <ul className="mt-1 text-humo">{t.items.map((i) => <li key={i.prendaId + i.talle}>{i.cantidad} x {prenda(i).nombre}, talle {i.talle}</li>)}</ul>
            </div>
            <button type="button" className="boton" onClick={() => ejecutar(enviarTraslado, { numero: t.numero }, 'Marcado en camino.')}>Ya salió</button>
          </Tarjeta>
        ))}
      </Grupo>

      <Grupo titulo="Separar para la tienda online" detalle="Se compraron por internet desde tu catálogo.">
        {p.separar.map((x) => (
          <Tarjeta key={x.numero}>
            <div className="space-y-3">
              {x.items.filter((i) => i.origenes.some((o) => o.ubicacionId === localId)).map((i) => (
                <MiniPrenda key={i.prendaId + i.talle} prenda={prenda(i)}>Talle {i.talle}, {i.origenes.find((o) => o.ubicacionId === localId).cantidad} u.<br />Pedido {x.numero} de {x.cliente.nombre}</MiniPrenda>
              ))}
            </div>
            <button type="button" className="boton" onClick={() => ejecutar(separarPedido, { numero: x.numero }, 'Separada. La Casa Central ya lo ve.')}>Ya la separé</button>
          </Tarjeta>
        ))}
      </Grupo>

      <Grupo titulo="Pedidos online que se retiran acá" detalle="Ya están pagos. Pedí el número de pedido.">
        {p.retiran.map((x) => (
          <Tarjeta key={x.numero}>
            <div className="text-sm">
              <p className="font-semibold">{x.numero}, {x.cliente.nombre}</p>
              <ul className="text-humo">{x.items.map((i) => <li key={i.prendaId + i.talle}>{i.cantidad} x {i.nombre}, talle {i.talle}</li>)}</ul>
            </div>
            <button type="button" className="boton" onClick={() => ejecutar(avanzarPedido, { numero: x.numero, estado: 'entregado' }, 'Entregado.')}>Lo retiró</button>
          </Tarjeta>
        ))}
      </Grupo>

      <Grupo titulo="Esperando que te la manden" detalle="Ya le avisamos al otro local.">
        {p.esperando.map((x) => (
          <Tarjeta key={x.numero}>
            <MiniPrenda prenda={prenda(x)}>
              Talle {x.talle}, {x.numero}<br />{x.entrega === 'retira' ? <>La busca {x.clienta.nombre} en <Lugar id={x.origen} /></> : <>La tiene <Lugar id={x.origen} />, para {x.clienta.nombre}</>}
            </MiniPrenda>
            <Cancelar pedido={x} />
          </Tarjeta>
        ))}
      </Grupo>
    </>
  )
}

function Cancelar({ pedido }) {
  const { ejecutar } = useSistema()
  const texto = pedido.pagado ? ` Se devuelven ${pesos(pedido.pagado)} de la caja.` : ''
  return (
    <button type="button" className="self-start text-[13px] text-humo underline underline-offset-4 hover:text-labial"
      onClick={() => { if (confirm(`¿Cancelar el pedido ${pedido.numero}?${texto}`)) ejecutar(cancelarPedidoLocal, { numero: pedido.numero }, 'Pedido cancelado.') }}>
      Cancelar pedido
    </button>
  )
}

function EntregarConCodigo({ pedido }) {
  const { ejecutar } = useSistema()
  const [codigo, setCodigo] = useState('')
  return (
    <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); ejecutar(entregarPedidoLocal, { numero: pedido.numero, codigo }, 'Entregada.') }}>
      <input className="campo min-w-0 flex-1" inputMode="numeric" value={codigo} onChange={(e) => setCodigo(e.target.value)} aria-label="Código del ticket" placeholder="Código del ticket" />
      <button type="submit" className="boton px-5">Entregar</button>
    </form>
  )
}

function ParaEntregar({ pedido, prenda }) {
  const { ejecutar, localId } = useSistema()
  const [medio, setMedio] = useState('efectivo')
  const saldo = pedido.total - pedido.pagado
  const texto = encodeURIComponent(`Hola ${pedido.clienta.nombre.split(' ')[0]}! Ya llegó tu ${prenda.nombre} talle ${pedido.talle} a ${ubicacion(localId).nombre}. Te esperamos!`)
  return (
    <Tarjeta>
      <MiniPrenda prenda={prenda}>Talle {pedido.talle}, {pedido.numero}<br />{pedido.clienta.nombre}, {saldo ? `falta pagar ${pesos(saldo)}` : 'ya está paga'}</MiniPrenda>
      {saldo > 0 && (
        <select className="campo" value={medio} onChange={(e) => setMedio(e.target.value)} aria-label="Con qué paga el saldo">{MEDIOS.map((m) => <option key={m.id} value={m.id}>Paga el saldo con {m.nombre}</option>)}</select>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="boton flex-1 px-4" onClick={() => ejecutar(entregarPedidoLocal, { numero: pedido.numero, medio }, 'Entregada.')}>{saldo ? `Cobrar ${pesos(saldo)} y entregar` : 'Entregar'}</button>
        <a className="boton-borde px-4" target="_blank" rel="noreferrer" href={`https://wa.me/${telefonoWhatsApp(pedido.clienta.telefono)}?text=${texto}`}><IconoWhatsApp className="size-[18px]" /> Avisarle</a>
      </div>
      <Cancelar pedido={pedido} />
    </Tarjeta>
  )
}

function SinEncontrar({ pedido, prenda }) {
  const { base, ejecutar, localId } = useSistema()
  const otros = UBICACIONES.filter((u) => u.id !== localId && existencia(base, u.id, pedido.prendaId, pedido.talle).disponible > 0)
  return (
    <Tarjeta>
      <MiniPrenda prenda={prenda}>Talle {pedido.talle}, {pedido.numero}<br />Para {pedido.clienta.nombre}. No estaba en <Lugar id={pedido.origen} /></MiniPrenda>
      {otros.length ? (
        <div className="flex flex-wrap gap-2">
          {otros.map((u) => <button key={u.id} type="button" className="boton px-4" onClick={() => ejecutar(pedirAOtro, { numero: pedido.numero, origen: u.id }, `Se la pedimos a ${u.corto}.`)}>Pedir a {u.corto}</button>)}
        </div>
      ) : <p className="text-sm text-humo">No queda en ningún otro lugar.</p>}
      <Cancelar pedido={pedido} />
    </Tarjeta>
  )
}
