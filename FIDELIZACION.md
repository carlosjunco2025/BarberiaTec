# Fidelización y promociones

En **Administración → Fidelización**, gerencia define los puntos por sol completo de servicio cobrado. El valor inicial es 1 y se puede elegir entre 0 y 10. Usar 0 pausa la acumulación. Se respetan las visitas y puntos existentes, sin recalcular ventas pasadas. El nivel se actualiza al cobrar según las visitas de la tarjeta. Bronce abarca hasta 4 visitas, Plata de 5 a 9 y Oro desde 10.

## Beneficios

Crea un código único por barbería con un descuento del 1 al 99 %, compra mínima, fechas inclusivas en hora de Lima y cupo total. El cupo 0 es ilimitado. Un costo de 0 puntos crea una promoción directa. Un costo mayor crea una recompensa. Cada beneficio se permite una sola vez por cliente y se puede pausar. Para cambiar condiciones, pausa el anterior y crea un código nuevo para conservar el historial.

## Cobro

En Agenda, elige un beneficio disponible en una cita confirmada que ya empezó. Verifica con el titular que desea gastar sus puntos. El formulario muestra el total y el saldo previsto. No se combinan promociones. Al confirmar, el servidor comprueba condiciones, cupos y puntos dentro de la misma transacción que registra el cobro y la comisión. Si cambió el saldo, actualiza la agenda antes de continuar.

El dinero de caja y la comisión corresponden al importe neto del servicio. Por ejemplo, con 20 % de descuento sobre S/ 50 se cobran S/ 40 y una comisión del 45 % genera S/ 18. Los puntos de esa visita se calculan después del descuento y no pueden usarse para pagar el mismo canje. Las ventas de productos quedan fuera del programa.

En **Mi cita** se muestran el ahorro y los puntos de esa operación. El saldo general se consulta desde el panel. En **Movimientos** aparecen los últimos 100 cobros del programa.

## Recuperación de clientes

Registra la autorización previa del cliente en Fidelización → Clientes. Un cambio del WhatsApp en la ficha retira el permiso. En Campañas, selecciona un beneficio activo y 30, 60 o 90 días sin volver. Se excluyen clientes sin visita completada, sin permiso, con cita pendiente o confirmada próxima, sin puntos suficientes o que ya canjearon el beneficio.

Revisa el borrador en WhatsApp y decide si lo envías. Marca el contacto manualmente solo después del envío. Si el cliente solicita la baja, retira su permiso desde Clientes. El panel no lee respuestas de WhatsApp ni hace envíos automáticos.

## Actualización

En Windows, el arranque local actualiza el esquema y verifica el respaldo. Para actualizar una base de fase 5 fuera de la instalación local, detén escrituras, verifica tu respaldo y aplica una sola vez `npx prisma db execute --schema prisma/schema.prisma --file prisma/loyalty.sql`. Genera el cliente con `npm run db:generate`. Las instalaciones nuevas usan el esquema completo. Los respaldos nuevos incluyen las cinco tablas adicionales y el restaurador admite los respaldos previos de 23 tablas.
