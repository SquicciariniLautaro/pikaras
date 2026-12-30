// Las tres cajas, cada una por separado. La Casa Central no cobra, pero el
// administrador puede hacer el arqueo de cualquiera cuando esta en el local.
import { useState } from 'react'
import { LOCALES } from '../../datos/locales.js'
import { cuando, diaYHora } from '../../servicios/fechas.js'
import { pesos } from '../../servicios/precios.js'
import { cajaAbierta, controlesDeCaja, darAdministrador, efectivoEsperado, esAdministrador } from '../../servicios/reglas.js'
import { ContarCaja, ControlesDeCaja, Diferencia } from '../Arqueo.jsx'
import { useSistema } from '../sesion.jsx'
import { Caja, Lugar, Opciones, Titulo } from '../ui.jsx'

export default function Cajas() {
  const { base, quien, ejecutar } = useSistema()
  const [contando, setContando] = useState(null)
  const [localId, setLocalId] = useState('')

  return (
    <>
      <Titulo detalle="Cada local tiene la suya. Cuenta cualquiera del local, pero si faltó o sobró lo ves solo vos y quien tenga permiso.">Cajas</Titulo>
      <ul className="grid gap-4 md:grid-cols-3">
        {LOCALES.map((l) => {
          const caja = cajaAbierta(base, l.id)
          const ultimo = controlesDeCaja(base, quien, l.id)[0]
          return (
            <li key={l.id} className="flex flex-col rounded-3xl border border-linea bg-white p-5">
              <p className="flex items-center justify-between gap-2"><Lugar id={l.id} className="font-semibold" />
                <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${caja ? 'bg-emerald-100 text-emerald-900' : 'bg-neutral-200'}`}>{caja ? 'Abierta' : 'Cerrada'}</span></p>
              {caja ? (
                <>
                  <p className="mt-4 text-[13px] text-humo">Efectivo que tiene que haber</p>
                  <p className="text-3xl font-extrabold tracking-tight tabular-nums">{pesos(efectivoEsperado(caja))}</p>
                  <p className="mt-1 text-[13px] text-humo">La abrió {caja.abrio}, {cuando(caja.apertura)}</p>
                </>
              ) : <p className="mt-4 text-sm text-humo">La tiene que abrir alguien del local para empezar a vender.</p>}
              {ultimo && (
                <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-linea pt-4 text-[13px]">
                  <span>{ultimo.tipo === 'cierre' ? 'Último cierre' : 'Último arqueo'}, {diaYHora(ultimo.fecha)}</span><Diferencia monto={ultimo.diferencia} />
                </p>
              )}
              {caja && <div className="mt-auto pt-5"><button type="button" className="boton-borde w-full" onClick={() => setContando(l.id)}>Hacer arqueo</button></div>}
            </li>
          )
        })}
      </ul>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Arqueos y cierres</h2>
        <div className="mb-2"><Opciones etiqueta="Local" valor={localId} alCambiar={setLocalId} opciones={[{ id: '', nombre: 'Los tres locales' }, ...LOCALES.map((l) => ({ id: l.id, nombre: l.corto }))]} /></div>
        <ControlesDeCaja localId={localId} conLugar />
      </section>

      <Caja titulo="Quién más puede ver los arqueos" detalle="Con el permiso de administrador, esa persona ve los arqueos y cierres de su local. De los otros locales, no." className="mt-10">
        <div className="grid gap-5 sm:grid-cols-3">
          {LOCALES.map((l) => (
            <fieldset key={l.id}>
              <legend className="mb-2 text-sm font-semibold"><Lugar id={l.id} /></legend>
              {l.equipo.map((nombre) => (
                <label key={nombre} className="flex min-h-11 items-center gap-3 text-sm">
                  <input type="checkbox" className="size-5 accent-black" checked={esAdministrador(base, { puerta: l.id, nombre })}
                    onChange={(e) => ejecutar(darAdministrador, { localId: l.id, nombre, tiene: e.target.checked }, e.target.checked ? `${nombre} ya ve los arqueos de ${l.corto}.` : `${nombre} ya no ve los arqueos.`)} />
                  {nombre}
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      </Caja>
      {contando && <ContarCaja localId={contando} alCerrar={() => setContando(null)} />}
    </>
  )
}
