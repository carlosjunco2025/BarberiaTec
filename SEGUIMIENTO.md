# Adelantos y recuperación

En Administración → Adelantos y retorno, el propietario configura cada función por separado. Ambas comienzan desactivadas.

## Prueba local

Ejecuta npm run saas:local. El arranque verifica un respaldo y aplica prisma/retention.sql a instalaciones anteriores. Los proyectos nuevos usan el esquema Prisma. El simulador requiere BT_DEPOSIT_DEMO=1 y se bloquea en producción. No acepta tarjetas, no inicia transferencias ni procesa dinero.

El formulario de reserva solicita aceptación antes de bloquear el horario. El enlace privado de la cita permite simular el adelanto y cancelar. El plazo queda limitado por el inicio de la cita. La cancelación dentro del plazo gratuito devuelve el adelanto de prueba. Fuera de plazo se retiene. Si el local cancela, se devuelve. Una ausencia conserva el adelanto.

En pruebas, caja registra solo el saldo restante del servicio y los productos. El adelanto simulado nunca suma ingresos. Las comisiones siguen usando el total del ticket con el descuento aplicado. Usa datos ficticios y evita mezclar simulaciones con operaciones reales.

## Seguimiento

El proceso local ejecuta scripts/retention.ts cada minuto. Al consultar disponibilidad se ignoran directamente las retenciones vencidas. En otras instalaciones, tras migrar y regenerar Prisma, programa node --import tsx scripts/retention.ts con DATABASE_URL configurada.

La cola usa las últimas ocho visitas completadas y la mediana de intervalos de 4 a 90 días. Con menos de dos intervalos válidos usa el plazo configurado. Se requiere consentimiento vigente para el WhatsApp actual. Se excluye a quien ya tenga una cita futura. Solo se admite un aviso registrado por última visita y se respeta la pausa con otras campañas.

Entre las 9 y las 20 de Lima, prepara y revisa el mensaje. El envío requiere una decisión manual. Confirma el envío en el panel dentro de los 30 minutos siguientes a la preparación. Si recibes una baja, retira el permiso desde Fidelización → Clientes. El sistema no recibe respuestas de WhatsApp. Los enlaces usan NEXT_PUBLIC_APP_URL. Una dirección 127.0.0.1 sirve solo en el ordenador local.

El indicador de retorno cuenta reservas web confirmadas o completadas creadas en los 14 días posteriores al aviso. Es una coincidencia temporal, no una atribución causal.
