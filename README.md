# Pikaras: boceto del sistema

Boceto navegable del sistema de Pikaras (ropa femenina, Perico, Jujuy): Casa Central, tres
locales con su propia caja, el depósito y la tienda online. Es **solo frontend** y se publica
en GitHub Pages. Todos los datos son inventados.

```
Pikaras Mayorista ─┐
Pikaras Minorista 1 ├──> una sola base ──> Casa Central (ve y configura todo; no vende ni cobra)
Pikaras Minorista 2 ┤         ↑
Tienda online ──────┘      Depósito
```

**Límite del boceto:** la "base" vive en el navegador de cada uno. Entre pestañas del mismo
navegador se actualiza al instante; entre dos teléfonos distintos no se comparte nada.

## Pantallas

| Dirección | Qué es |
| --- | --- |
| `/` | Tienda general: vende lo que hay en el depósito |
| `/catalogo/mayorista`, `/catalogo/minorista-1`, `/catalogo/minorista-2` | Catálogo de cada local (depósito + su stock). El mayorista usa precio mayorista y compra mínima |
| `/prenda/:id`, `/compra`, `/pedido/:numero` | Prenda (con giro sacado de un video y 3D de muestra), compra y seguimiento del pedido |
| `/cuenta` | Registro, ingreso, recuperar y cambiar contraseña, pedidos, favoritos y datos |
| `/arrepentimiento` | Botón de arrepentimiento |
| `/sistema` | Elegir por qué puerta entrar (también desde el candado del pie) |
| `/sistema/central` | Resumen, cajas y arqueos, pedidos online, stock, traslados, finanzas, clientas, promos y configuración de la tienda |
| `/sistema/local/:local` | Caja y arqueos (pantalla principal), vender, entre locales, ventas y cambios, stock |
| `/sistema/ticket/:numero`, `/sistema/etiqueta/:numero` | Ticket de 80 mm y rótulo de 10x15 cm |

Para probar la tienda sin registrarse, el ingreso ofrece una cuenta de ejemplo.

## Cobro simple (sitio aparte)

Otro sitio, publicado en Vercel (proyecto `pikaras-cobro`), que sale de este mismo código pero **no
usa datos de ejemplo: ahí se anotan ventas de verdad**. Abrir caja, escribir la prenda y el precio,
cobrar (efectivo, transferencia o combinado), ver la boleta en pantalla, cerrar y ver los días
anteriores. Sin códigos ni stock.

Las ventas quedan en el navegador de cada aparato (`pikaras.cobro.v1`), con copia en archivo. Por eso
no hay que cambiar ni la dirección del sitio ni el formato guardado sin pasar antes lo que ya tengan.

## Código (en `web/src/`)

| Carpeta | Qué hay |
| --- | --- |
| `servicios/` | Cálculo y reglas del negocio, sin React. `reglas.js` decide quién puede hacer qué y mueve stock y plata; `promos.js`, `precios.js` y `finanzas.js` hacen las cuentas |
| `datos/` | Locales, prendas, envíos y `semilla.js`, que arma los datos de ejemplo |
| `estado/` | `base.js` (lo que hoy se guarda en el navegador y mañana es la base real) y `tienda.jsx` |
| `sistema/` | Casa Central y locales |
| `cobro/` | El cobro simple. Sus reglas están en `servicios/cobro.js` y guarda con `estado/cobro.js` |
| `paginas/`, `componentes/` | Tienda online. `Paginas.jsx` corta todas las listas de a 10; `vestido3d.js` dibuja los modelos 3D de muestra (three.js, se baja solo al tocar "Ver en 3D") |

Las pantallas nunca cambian los datos directo: llaman a una regla, que se aplica entera o no se
aplica. En el sistema real cada regla pasa a ser una función de la base de datos.

## Comandos (en `web/`)

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Levantar el boceto |
| `npm run probar` | Pruebas de las cuentas y de las reglas (permisos, stock, caja, pedidos entre locales) |
| `npm run lint` / `npm run build` | Revisar y compilar |
| `npm run dev:cobro` / `npm run publicar:cobro` | Levantar el cobro simple / publicarlo en Vercel |
| `npm run build:demo` | Compilar para GitHub Pages (lo hace solo `.github/workflows/boceto.yml` al subir a main) |

Para confirmar con el cliente: precios, stock, tarifas, compra mínima mayorista, alias bancario,
nombres del equipo, direcciones y horarios.
