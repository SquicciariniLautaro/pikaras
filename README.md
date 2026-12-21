# Pikaras: tienda online (boceto)

Boceto de la tienda online de Pikaras (ropa femenina, Perico, Jujuy). Es **solo frontend**:
no hay base de datos todavía. Las prendas, la bolsa y los pedidos se guardan en el navegador.

| Pantalla | Dirección | Qué muestra |
| --- | --- | --- |
| Catálogo | `/` | Portada, recién llegados tipo reels, categorías como destacados de Instagram, filtros por talle |
| Prenda | `/prenda/:id` | Talles con stock, precio con transferencia, cuotas, consulta por WhatsApp |
| Compra | `/compra` | Datos, entrega (retiro, Andreani domicilio o sucursal, Vía Cargo) y pago (Mercado Pago, transferencia o combinado) |
| Pedido | `/pedido/:numero` | Confirmación con datos para transferir y botón para mandar el comprobante |
| Panel | `/panel` | Pedidos por estado, stock por talle, precios |
| Etiqueta | `/panel/etiqueta/:numero` | Rótulo 10x15 cm con QR para pegar en la bolsa |

| Comando (en `web/`) | Para qué |
| --- | --- |
| `npm run dev` | Levantar la demo |
| `npm run probar` | Pruebas de las cuentas (envío, descuento, pago combinado) |
| `npm run lint` / `npm run build` | Revisar y compilar |
| `npm run build:demo` | Compilar para GitHub Pages (lo hace solo `.github/workflows/boceto.yml` al subir a main) |

Datos de ejemplo para confirmar con el cliente: precios, stock, tarifas de envío,
descuento por transferencia (10%), cuotas, alias bancario, horario y dirección del local.
Están en `web/src/datos/`.
