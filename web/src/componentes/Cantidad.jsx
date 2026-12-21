import { IconoMas, IconoMenos } from './Iconos.jsx'

// Selector chico de cantidad. Bajar de 1 quita la prenda.
export default function Cantidad({ valor, maximo, alCambiar }) {
  return (
    <div className="inline-flex items-center rounded-full border border-linea">
      <button type="button" onClick={() => alCambiar(valor - 1)} className="grid size-8 place-items-center rounded-full hover:bg-polvo"
        aria-label={valor === 1 ? 'Quitar de la bolsa' : 'Una menos'}>
        <IconoMenos className="size-4" />
      </button>
      <span className="w-6 text-center text-sm font-medium" aria-live="polite">{valor}</span>
      <button type="button" onClick={() => alCambiar(valor + 1)} disabled={valor >= maximo}
        className="grid size-8 place-items-center rounded-full hover:bg-polvo disabled:opacity-30" aria-label="Una más">
        <IconoMas className="size-4" />
      </button>
    </div>
  )
}
