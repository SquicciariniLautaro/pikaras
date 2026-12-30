// Contar el efectivo de una caja: sirve para el arqueo (la caja sigue abierta) y
// para el cierre. Cuenta cualquiera, pero si falto o sobro lo ve solo un
// administrador; lo guardado no se puede cambiar.
import { useState } from 'react'
import { ubicacion } from '../datos/locales.js'
import { diaYHora } from '../servicios/fechas.js'
import { pesos } from '../servicios/precios.js'
import { BILLETES, cerrarCaja, controlesDeCaja, hacerArqueo, totalBilletes } from '../servicios/reglas.js'
import Paginas, { usePaginas } from '../componentes/Paginas.jsx'
import { useSistema } from './sesion.jsx'
import { Campo, Lugar, Modal, Monto, Opciones, Vacio } from './ui.jsx'

export function textoDiferencia(d) {
  return d === 0 ? 'Justa' : d < 0 ? `Faltan ${pesos(-d)}` : `Sobran ${pesos(d)}`
}

export function Diferencia({ monto }) {
  const color = monto === 0 ? 'bg-emerald-100 text-emerald-900' : monto < 0 ? 'bg-rose-100 text-vino' : 'bg-amber-100 text-amber-900'
  return <span className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap ${color}`}>{textoDiferencia(monto)}</span>
}

export function ContarCaja({ localId, cierra = false, alCerrar }) {
  const { ejecutar, quien } = useSistema()
  const [modo, setModo] = useState('billetes')
  const [cuantos, setCuantos] = useState({})
  const [total, setTotal] = useState('')
  const [nota, setNota] = useState('')
  const [listo, setListo] = useState(null)
  const local = ubicacion(localId)

  const billetes = Object.fromEntries(Object.entries(cuantos).map(([valor, n]) => [valor, Number(n) || 0]))
  const contado = modo === 'billetes' ? totalBilletes(billetes) : total
  const vacio = modo === 'billetes' ? Object.values(cuantos).every((n) => n === '') : total === ''

  function guardar(e) {
    e.preventDefault()
    if (cierra && !confirm(`¿Cerrar la caja con ${pesos(contado)} en efectivo?`)) return
    const r = ejecutar(cierra ? cerrarCaja : hacerArqueo, { localId, contado, billetes: modo === 'billetes' ? billetes : null, nota })
    if (r.ok) setListo({ contado, diferencia: r.diferencia })
  }

  if (listo?.diferencia === null) {
    return (
      <Modal titulo={cierra ? `Caja de ${local.corto} cerrada` : `Arqueo de ${local.corto} guardado`} alCerrar={alCerrar}>
        <p className="text-sm">Contaste <strong className="font-semibold">{pesos(listo.contado)}</strong>. Quedó anotado a nombre de {quien.nombre} y lo revisa el administrador.</p>
        {!cierra && <p className="mt-3 text-sm text-humo">La caja sigue abierta y podés seguir vendiendo. Si contaste mal, hacé otro arqueo.</p>}
        <button type="button" className="boton mt-6 w-full" onClick={alCerrar}>Listo</button>
      </Modal>
    )
  }

  if (listo) {
    return (
      <Modal titulo={cierra ? `Caja de ${local.corto} cerrada` : `Arqueo de ${local.corto} guardado`} alCerrar={alCerrar}>
        <p className={`text-4xl font-extrabold tracking-tight ${listo.diferencia < 0 ? 'text-labial' : ''}`}>{listo.diferencia === 0 ? 'La caja está justa' : textoDiferencia(listo.diferencia)}</p>
        <dl className="mt-5 space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-humo">Contado</dt><dd className="font-semibold">{pesos(listo.contado)}</dd></div>
          <div className="flex justify-between"><dt className="text-humo">Tenía que haber</dt><dd>{pesos(listo.contado - listo.diferencia)}</dd></div>
          <div className="flex justify-between"><dt className="text-humo">Lo contó</dt><dd>{quien.nombre}</dd></div>
        </dl>
        <p className="mt-5 text-sm text-humo">{cierra ? 'Queda en el historial de cajas.' : 'La caja sigue abierta y podés seguir vendiendo. Si contaste mal, hacé otro arqueo: este queda anotado.'}</p>
        <button type="button" className="boton mt-6 w-full" onClick={alCerrar}>Listo</button>
      </Modal>
    )
  }

  return (
    <Modal titulo={cierra ? `Cerrar la caja de ${local.corto}` : `Arqueo de ${local.corto}`} alCerrar={alCerrar}>
      <form onSubmit={guardar}>
        <p className="mb-4 text-sm text-humo">Contá todo el efectivo, incluido el cambio con el que se abrió. Cuenta {quien.nombre}.</p>
        <Opciones etiqueta="Cómo contás" valor={modo} alCambiar={setModo} opciones={[{ id: 'billetes', nombre: 'Contar billetes' }, { id: 'total', nombre: 'Escribir el total' }]} />
        {modo === 'billetes' ? (
          <ul className="mt-4 divide-y divide-linea">
            {BILLETES.map((valor) => (
              <li key={valor}>
                <label className="grid grid-cols-[5rem_1fr_6.5rem] items-center gap-3 py-1.5 text-sm">
                  <span className="font-semibold tabular-nums">{pesos(valor)}</span>
                  <input className="campo max-w-28 px-3 py-2 text-center" inputMode="numeric" placeholder="0" aria-label={`Cantidad de billetes de ${pesos(valor)}`} value={cuantos[valor] ?? ''}
                    onChange={(e) => setCuantos({ ...cuantos, [valor]: e.target.value.replace(/\D/g, '').slice(0, 5) })} />
                  <span className="text-right tabular-nums text-humo">{pesos((billetes[valor] ?? 0) * valor)}</span>
                </label>
              </li>
            ))}
            <li className="py-2"><Campo etiqueta="Monedas y billetes más chicos, en pesos"><Monto valor={cuantos.otros ?? ''} alCambiar={(n) => setCuantos({ ...cuantos, otros: n })} /></Campo></li>
          </ul>
        ) : <Campo etiqueta="Efectivo contado" className="mt-4"><Monto valor={total} alCambiar={setTotal} /></Campo>}
        <Campo etiqueta="Observación (opcional)" className="mt-3"><input className="campo" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Falta un vuelto, se rompió un billete" /></Campo>
        <div className="sticky -bottom-5 -mx-5 mt-4 flex items-center justify-between gap-4 border-t border-linea bg-white px-5 py-4">
          <p className="text-sm text-humo">Contado<strong className="block text-2xl leading-tight font-extrabold tracking-tight text-tinta tabular-nums">{pesos(contado || 0)}</strong></p>
          <button type="submit" className="boton" disabled={vacio}>{cierra ? 'Cerrar caja' : 'Guardar arqueo'}</button>
        </div>
      </form>
    </Modal>
  )
}

// Lista de arqueos y cierres. En un local, los suyos; en la Casa Central, los del
// local que se elija.
export function ControlesDeCaja({ localId, conLugar = false }) {
  const { base, quien } = useSistema()
  const [tipo, setTipo] = useState('todos')
  const [abierto, setAbierto] = useState(null)
  const lista = controlesDeCaja(base, quien, localId).filter((c) => tipo === 'todos' || c.tipo === tipo)
  const paginas = usePaginas(lista, { clave: `${tipo} ${localId}` })
  return (
    <>
      <div className="mb-3"><Opciones etiqueta="Qué ver" valor={tipo} alCambiar={setTipo} opciones={[{ id: 'todos', nombre: 'Todos' }, { id: 'arqueo', nombre: 'Arqueos' }, { id: 'cierre', nombre: 'Cierres' }]} /></div>
      {lista.length === 0 ? <Vacio>Todavía no hay ninguno.</Vacio> : (
        <ul className="divide-y divide-linea rounded-2xl border border-linea bg-white">
          {paginas.visibles.map((c) => (
            <li key={c.clave}>
              <button type="button" aria-expanded={abierto === c.clave} onClick={() => setAbierto(abierto === c.clave ? null : c.clave)}
                className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left text-sm hover:bg-polvo/50">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-x-2.5 font-semibold">{c.tipo === 'cierre' ? 'Cierre' : 'Arqueo'}{conLugar && <Lugar id={c.localId} className="font-medium" />}</span>
                  <span className="block text-[13px] text-humo">{diaYHora(c.fecha)}, {c.quien}</span>
                </span>
                <span className="text-right"><span className="mb-1 block font-semibold tabular-nums">{pesos(c.contado)}</span><Diferencia monto={c.diferencia} /></span>
              </button>
              {abierto === c.clave && (
                <div className="animate-entrar px-4 pb-4 text-[13px]">
                  <p>Se contaron {pesos(c.contado)} y tenía que haber {pesos(c.esperado)}.</p>
                  {c.nota && <p className="mt-1">Observación: {c.nota}</p>}
                  {c.billetes && <p className="mt-1 text-humo">{Object.entries(c.billetes).filter(([, n]) => n).sort((a, z) => Number(z[0]) - Number(a[0])).map(([v, n]) => (v === 'otros' ? `${pesos(n)} en monedas y chicos` : `${n} de ${pesos(Number(v))}`)).join(', ')}</p>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Paginas {...paginas} de={tipo === 'arqueo' ? 'arqueos' : tipo === 'cierre' ? 'cierres' : 'arqueos y cierres'} />
    </>
  )
}
