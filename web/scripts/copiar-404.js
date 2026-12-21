// GitHub Pages no sabe que es una pagina de React: si alguien abre o recarga
// /pikaras/prenda/top-perla, busca ese archivo, no lo encuentra y muestra
// 404.html. Copiando index.html como 404.html, ese "error" carga el sitio
// y React muestra la pagina correcta.
import fs from 'node:fs'
import path from 'node:path'

const dist = path.resolve(import.meta.dirname, '..', 'dist')
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html'))
fs.writeFileSync(path.join(dist, '.nojekyll'), '')
console.log('404.html y .nojekyll listos')
