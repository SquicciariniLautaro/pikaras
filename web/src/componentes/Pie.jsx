// Pie de pagina, en dos partes:
//   * el de Pikaras: logo, local, WhatsApp, Instagram y el candado discreto
//     que lleva al sistema;
//   * debajo, la firma de Lambda Soluciones Digitales (negro, λ amarilla con
//     brillo y grilla de puntos), la misma de los otros trabajos.
import { Link } from 'react-router'
import { LOCALES } from '../datos/locales.js'
import { FIRMA, NEGOCIO } from '../datos/negocio.js'
import { IconoInstagram, IconoLocal, IconoWhatsApp } from './Iconos.jsx'

export default function Pie() {
  return (
    <footer className="mt-24">
      <PieDelLocal />
      <FirmaLambda />
    </footer>
  )
}

function PieDelLocal() {
  return (
    <section className="bg-tinta text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Pikaras" className="h-12 w-auto invert" />
          <p className="mt-4 max-w-xs text-sm text-white/70">
            Ropa para salir, para el finde y para todos los días.
          </p>
        </div>
        <div className="space-y-3 text-sm">
          <h2 className="font-semibold">Los locales</h2>
          {LOCALES.map((l) => (
            <p key={l.id} className="flex gap-2 text-white/70"><IconoLocal className="size-5 shrink-0" /><span>{l.nombre}<br />{l.lugar}</span></p>
          ))}
          <p className="text-white/70">{NEGOCIO.horario}</p>
        </div>
        <div className="space-y-3 text-sm">
          <h2 className="font-semibold">Hablemos</h2>
          <a href={`https://wa.me/${NEGOCIO.whatsapp}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-white/70 hover:text-white">
            <IconoWhatsApp /> WhatsApp
          </a>
          <a href={`https://www.instagram.com/${NEGOCIO.instagram}/`} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-white/70 hover:text-white">
            <IconoInstagram /> @{NEGOCIO.instagram}
          </a>
          <p><Link to="/cuenta" className="text-white/70 hover:text-white">Mi cuenta y mis pedidos</Link></p>
          <p><Link to="/arrepentimiento" className="inline-block rounded-full border border-white/50 px-4 py-2 font-medium hover:border-white hover:bg-white hover:text-black">Botón de arrepentimiento</Link></p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 text-xs text-white/50 sm:px-6">
          <span>© {new Date().getFullYear()} Pikaras</span>
          <Link to="/sistema" aria-label="Ingreso al sistema" title="Ingreso al sistema"
            className="rounded p-1 text-white/50 transition-colors hover:text-white focus-visible:text-white">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  )
}

function FirmaLambda() {
  return (
    <a
      href={FIRMA.instagram}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative block overflow-hidden border-t border-white/5 bg-black"
      aria-label={`Sitio realizado por ${FIRMA.nombre}. Ver su Instagram`}
    >
      {/* Grilla sutil de puntos, como en su Instagram. */}
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: 'radial-gradient(rgb(255 214 10 / 0.35) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
        aria-hidden="true"
      />
      <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 pt-6 pb-10 text-center sm:flex-row sm:items-start sm:justify-between sm:px-6 sm:pb-12 sm:text-left">
        <div className="flex items-center gap-3">
          <span
            className="grid size-11 shrink-0 place-items-center rounded-full bg-[radial-gradient(circle,#2a2405_0%,#000_70%)] text-2xl font-bold text-lambda ring-1 ring-lambda/25 transition group-hover:scale-110"
            style={{ textShadow: '0 0 8px rgb(255 214 10 / 0.9), 0 0 22px rgb(255 214 10 / 0.6)' }}
            aria-hidden="true"
          >
            λ
          </span>
          <span className="leading-tight">
            <span className="block text-[11px] tracking-[0.25em] text-white/50 uppercase">Diseño y desarrollo</span>
            <span className="block text-sm font-semibold text-white">
              Lambda <span className="text-lambda">Soluciones Digitales</span>
            </span>
          </span>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-lambda/40 px-4 py-1.5 text-xs font-medium text-lambda transition group-hover:border-lambda group-hover:bg-lambda group-hover:text-black">
          <IconoInstagram className="size-4" />
          @lambdasoluciones
        </span>
      </div>
    </a>
  )
}
