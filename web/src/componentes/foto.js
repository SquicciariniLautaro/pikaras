// Direccion de la foto de una prenda: las de la demo estan en /public/prendas y
// las que se cargan desde la Casa Central quedan guardadas adentro de la base.
export function urlFoto(foto) {
  return foto.startsWith('data:') ? foto : `${import.meta.env.BASE_URL}prendas/${foto}`
}

// Achica la foto elegida para que entre en el navegador.
export async function achicarFoto(archivo, ancho = 600) {
  const imagen = await createImageBitmap(archivo)
  const escala = Math.min(1, ancho / imagen.width)
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(imagen.width * escala)
  lienzo.height = Math.round(imagen.height * escala)
  lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
  return lienzo.toDataURL('image/jpeg', 0.75)
}

// Un paso de un video, con tope: hay formatos que el navegador nunca termina de abrir.
function esperar(video, evento, accion) {
  return new Promise((listo, falla) => {
    const reloj = setTimeout(() => falla(new Error('Tarda demasiado.')), 15000)
    video.addEventListener(evento, () => { clearTimeout(reloj); listo() }, { once: true })
    video.addEventListener('error', () => { clearTimeout(reloj); falla(new Error('No se puede leer.')) }, { once: true })
    accion()
  })
}

// De un video de la prenda dando una vuelta saca fotos parejas, para verla girar.
export async function sacarGiro(archivo, cuantas = 24, ancho = 320) {
  const video = document.createElement('video')
  Object.assign(video, { muted: true, playsInline: true, preload: 'auto' })
  const direccion = URL.createObjectURL(archivo)
  try {
    await esperar(video, 'loadeddata', () => { video.src = direccion; video.load() })
    // Algunos videos no dicen cuanto duran hasta que se los manda al final.
    if (!Number.isFinite(video.duration)) await esperar(video, 'seeked', () => { video.currentTime = 1e6 })
    const duracion = Number.isFinite(video.duration) ? video.duration : video.currentTime
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.min(ancho, video.videoWidth)
    lienzo.height = Math.round((lienzo.width * video.videoHeight) / video.videoWidth)
    const fotos = []
    for (let i = 0; i < cuantas; i++) {
      await esperar(video, 'seeked', () => { video.currentTime = Math.max(0.001, (duracion * i) / cuantas) })
      lienzo.getContext('2d').drawImage(video, 0, 0, lienzo.width, lienzo.height)
      fotos.push(lienzo.toDataURL('image/jpeg', 0.6))
    }
    return fotos
  } finally {
    video.removeAttribute('src')
    URL.revokeObjectURL(direccion)
  }
}
