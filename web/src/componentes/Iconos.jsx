// Iconos de trazo fino, todos del mismo grosor.
function Icono({ children, className = 'size-5', ...resto }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} {...resto}>
      {children}
    </svg>
  )
}

export const IconoBolsa = (p) => (
  <Icono {...p}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></Icono>
)
export const IconoCerrar = (p) => (
  <Icono {...p}><path d="M6 6l12 12M18 6 6 18" /></Icono>
)
export const IconoMas = (p) => (
  <Icono {...p}><path d="M12 5v14M5 12h14" /></Icono>
)
export const IconoMenos = (p) => (
  <Icono {...p}><path d="M5 12h14" /></Icono>
)
export const IconoCamion = (p) => (
  <Icono {...p}><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.5" /><circle cx="17" cy="17.5" r="1.5" /></Icono>
)
export const IconoTarjeta = (p) => (
  <Icono {...p}><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18" /></Icono>
)
export const IconoBanco = (p) => (
  <Icono {...p}><path d="M3 10 12 5l9 5M5 10v8M19 10v8M9 10v8M15 10v8M3 19h18" /></Icono>
)
export const IconoLocal = (p) => (
  <Icono {...p}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></Icono>
)
export const IconoFlecha = (p) => (
  <Icono {...p}><path d="M15 6l-6 6 6 6" /></Icono>
)
export const IconoCheck = (p) => (
  <Icono {...p}><path d="M5 12.5 10 17l9-10" /></Icono>
)
export const IconoImprimir = (p) => (
  <Icono {...p}><path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" /><path d="M7 14h10v6H7z" /></Icono>
)

export function IconoWhatsApp({ className = 'size-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.36A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.1.81.83-3-.2-.31a8.2 8.2 0 1 1 6.97 3.83Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.56.12-.16.25-.64.8-.79.97-.14.16-.29.18-.54.06a6.7 6.7 0 0 1-3.32-2.9c-.25-.43.25-.4.72-1.33.08-.16.04-.3-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.41-.56-.42h-.48a.92.92 0 0 0-.66.31 2.78 2.78 0 0 0-.87 2.07 4.83 4.83 0 0 0 1.01 2.56 11.04 11.04 0 0 0 4.23 3.74c1.57.68 2.19.74 2.98.62.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.08.14-1.18-.06-.1-.22-.16-.47-.29Z" />
    </svg>
  )
}

export function IconoInstagram({ className = 'size-5' }) {
  return (
    <Icono className={className}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r=".6" fill="currentColor" /></Icono>
  )
}
export const IconoOjo = (p) => (
  <Icono {...p}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></Icono>
)
export const IconoOjoTachado = (p) => (
  <Icono {...p}><path d="M10 5.7A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.7 3.4M6.4 7.2A15.6 15.6 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.6-1.3" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M4 4l16 16" /></Icono>
)
export const IconoPersona = (p) => (
  <Icono {...p}><circle cx="12" cy="8" r="4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></Icono>
)
export const IconoCorazon = ({ lleno, ...p }) => (
  <Icono {...p} fill={lleno ? 'currentColor' : 'none'}><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10C19.5 15.4 12 20 12 20Z" /></Icono>
)
export const IconoBuscar = (p) => (
  <Icono {...p}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></Icono>
)
export const IconoAviso = (p) => (
  <Icono {...p}><path d="M12 4 2.8 19.5h18.4L12 4Z" /><path d="M12 10v4.5M12 17v.2" /></Icono>
)
