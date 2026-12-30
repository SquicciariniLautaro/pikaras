// Contrasenas de la demo. Nunca se guarda la contrasena, solo su huella. En el
// sistema real de esto se encarga el servidor de usuarios (Supabase).
export async function huella(clave, sal = crypto.randomUUID()) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + clave))
  return { sal, hash: [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('') }
}

export async function coincide(clave, guardada) {
  if (!guardada) return false
  return (await huella(clave, guardada.sal)).hash === guardada.hash
}

export function errorDeClave(clave) {
  if (clave.length < 8) return 'La contraseña tiene que tener al menos 8 caracteres.'
  if (!/\d/.test(clave) || !/[a-z]/i.test(clave)) return 'Usá al menos una letra y un número.'
  return null
}
