# Propuesta: una ficha, una sorpresa

Demo aislada: `preview/mystery-tiles.html` (inglés con `?lang=en`). No se carga desde la tienda, no cambia el popup existente, no llama APIs de la tienda, no captura datos ni crea cupones.

## Premios propuestos — México / MXN

| Bono | Mínimo en productos elegibles | Costo máximo como porcentaje del mínimo | Frecuencia propuesta |
| --- | ---: | ---: | ---: |
| $100 MXN | $2,500 MXN | 4% | 60% |
| $150 MXN | $4,000 MXN | 3.75% | 30% |
| $200 MXN | $6,000 MXN | 3.33% | 10% |

El máximo de estos tres niveles es **4%**. El costo nominal medio de un premio redimido sería $125 con esa distribución; no estima conversión ni utilidad. Los porcentajes son límites del incentivo, no prueba de margen neto. Antes de activar hay que validar costo, comisiones de pago/venta, impuestos y empaque de los productos elegibles.

No proponer envío gratis: el costo cambia por destino. No regalar productos físicos sin validar costo y stock. La versión inglesa es traducción del demo mexicano; una campaña estadounidense requeriría importes y mínimos independientes en USD.

## Reglas propuestas, pendientes de aprobación

- Un bono por cliente, en una compra. Validez de 7 días desde su emisión real; sin contadores artificiales.
- No combinar con promociones, códigos de referidos, bundles rebajados ni productos con descuento. Mantener el descuento que ya corresponda si resulta mejor.
- Mínimo calculado exclusivamente sobre mercancía elegible, antes de envío; el bono no descuenta envío ni se canjea por efectivo.
- Validación y emisión atómica del lado del servidor, identificador de campaña y código de uso único; actualizar todos los flujos de checkout/PayPal al integrar.
- Asignar un premio una vez por participante, no desde Math.random del cliente. En esta demo el azar es solo visual y sin valor monetario.
- Tope global y pausa automática pendientes de definir con el presupuesto real. Propuesta inicial: reservar el costo máximo al emitir cada bono, con una bolsa total de $5,000 MXN y pausar nuevas emisiones al agotarla, respetando los ya emitidos.
- No exigir teléfono. Si se decide capturar correo, usar consentimiento claro y emitir el premio real solo tras la validación prevista. No crear premios ficticios o urgencias que se reinicien.

La elección de una ficha es una revelación de un beneficio, no un juego de combinar tres resultados. El texto lo explica para que la interacción no prometa una habilidad o mecanismo inexistente.
