// Lo que hay en este local y, al lado, en los demas. Desde aca no se modifica:
// el stock cambia vendiendo, recibiendo o desde la Casa Central.
import TablaStock from '../TablaStock.jsx'
import { Titulo } from '../ui.jsx'

export default function StockLocal() {
  return (
    <>
      <Titulo detalle="Lo tuyo y lo de los demás, en vivo. Para corregir un número, avisá a la Casa Central.">Stock</Titulo>
      <TablaStock />
    </>
  )
}
