# Pagos de prueba en Perú

Inicia BarberiaTec con `npm run saas:local`. Entra como propietario de una barbería con acceso vigente. Desde Caja o Mi suscripción, elige **Probar pagos con Yape**. También puedes abrir [Pagos de prueba](http://127.0.0.1:3311/admin/pagos-prueba).

## Sin credenciales

La simulación local no hace peticiones externas. Prueba un QR pendiente y su respuesta con TAYPI, o un servicio y un resultado de cargo con Culqi. El QR local solo contiene texto de demostración. No hay QR bancario ni solicitud de datos personales. Las referencias son de prueba. No las registres como ingresos.

## Con credenciales del entorno de pruebas

Usa únicamente llaves de integración. En la raíz del proyecto crea o edita `.env.local`, excluido de Git. Completa solo el par del proveedor que vayas a probar y reinicia el servidor.

```dotenv
BT_PERU_SANDBOX=on
TAYPI_PUBLIC_KEY=
TAYPI_SECRET_KEY=
CULQI_PUBLIC_KEY=
CULQI_SECRET_KEY=
```

No uses prefijos NEXT_PUBLIC ni pegues secretos en capturas o mensajes. En el selector de entorno elige **Sandbox del proveedor**. Que se habilite la opción indica que las claves tienen formato de prueba. Su validez se comprueba al usarlas.

- **TAYPI** usa llaves taypi_pk_test_ y taypi_sk_test_. Genera un QR de pago único por el precio de catálogo del plan. Abre el [simulador oficial](https://sandbox.taypi.pe/simulator) en otro dispositivo y consulta después el estado. La consulta es manual, sin webhook ni mandato recurrente de Yape On File.
- **Culqi** usa pk_test_ y sk_test_. Selecciona un servicio visible desde S/ 1. Se usa el teléfono ficticio 900000001 y un código aleatorio de seis dígitos. El servidor solicita un token y realiza el cargo de prueba. No solicita teléfonos, códigos o tarjetas de clientes.
- Si la respuesta es incierta, revisa la operación en el panel de pruebas del proveedor antes de repetir. No hay reintentos automáticos. El historial y los eventos se guardan en tablas exclusivas de prueba. Ninguna operación liquida una orden, genera saldo, modifica una cita o registra un ingreso. No hay modo de producción.

## Verificación

Ejecuta `npm test`. Las pruebas de contratos sustituyen las respuestas de red y no validan la cuenta del proveedor. Para verificar el acceso externo hacen falta llaves de prueba habilitadas para el método.

[Ambientes de TAYPI](https://docs.taypi.pe/ambientes) · [Firma de TAYPI](https://docs.taypi.pe/seguridad) · [Yape de prueba](https://docs.culqi.com/es/documentacion/pagos-online/tarjetas-de-prueba) · [API de Culqi](https://apidocs.culqi.com/)


## Fase 8 · Laboratorio de pagos

- **Propietario**. Abre [Pagos de prueba](http://127.0.0.1:3311/admin/pagos-prueba). Elige QR local y un servicio. Simula la solicitud y luego la respuesta. Tras 15 minutos, la siguiente respuesta local vence el QR. También puedes vencerlo desde el historial. El QR contiene una referencia y céntimos de prueba. No es un enlace ni permite pagar.
- **Historial**. Busca por referencia o concepto y filtra por pasarela y estado. El importe y la comisión se fijan al crear el intento. Un reenvío con el mismo identificador no crea otro ingreso. Para probar el bloqueo desde la interfaz, abre una operación y pulsa Simular duplicado.
- **Conciliación**. Introduce el neto del extracto ficticio en soles. Una diferencia queda visible hasta que se registre el importe correcto. El historial conserva cada comparación. No hay conexión bancaria.
- **Devoluciones**. Simula una devolución por todo el saldo pendiente o por una parte. La comisión porcentual se recalcula sobre el importe retenido redondeando al céntimo. Vuelve a conciliar después de cada devolución. Estas acciones son internas, incluso para registros del sandbox.
- **Administrador central**. En [Finanzas](http://127.0.0.1:3311/plataforma/finanzas) abre cada barbería para ajustar sus métodos y comisión de plataforma (0 % inicial, sin afectar las comisiones de barberos). Los ingresos recurrentes usan solo planes activos de pago. Las proyecciones multiplican la mensualidad actual por el horizonte, sin suponer nuevas altas. Las transacciones simuladas figuran aparte.
- **Disponibilidad**. Las pantallas y operaciones del laboratorio se limitan al servidor local. No se necesitan claves para simular. La disponibilidad externa de TAYPI no está confirmada. No uses credenciales de producción.

## Mantenimiento

En la instalación local de Windows instala las dependencias del proyecto y arranca de nuevo con `npm run saas:local`. El arranque actualiza el cliente y aplica la migración con respaldo. Para una base externa de la fase anterior, realiza una copia de seguridad antes de aplicar una sola vez `prisma/payment-lab.sql` y regenerar Prisma.

Para incorporar otro proveedor amplía el registro en `src/lib/test-payments.ts`, agrega su identificador al esquema de solicitudes y su adaptador a `src/server/payment-lab.ts`. Define la disponibilidad y el flujo de interfaz y valida las respuestas específicas antes de mapearlas a estados comunes. Mantén los secretos en el servidor. El adaptador no debe escribir en caja, suscripciones ni saldo. Las tres tablas de prueba se incluyen en los respaldos.
