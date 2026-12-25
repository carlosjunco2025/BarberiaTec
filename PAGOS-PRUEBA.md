# Pagos de prueba en Perú

Inicia BarberiaTec con `npm run saas:local`. Entra como propietario de una barbería con acceso vigente. Desde Caja o Mi suscripción, elige **Probar pagos con Yape**. También puedes abrir [Pagos de prueba](http://127.0.0.1:3311/admin/pagos-prueba).

## Sin credenciales

La simulación local no hace peticiones externas. Prueba un QR pendiente y su respuesta con TAYPI, o un servicio y un resultado de cargo con Culqi. No hay QR bancario ni solicitud de datos personales. Las referencias son de prueba. No las registres como ingresos.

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
- Si la respuesta es incierta, revisa la operación en el panel de pruebas del proveedor antes de repetir. No hay reintentos automáticos. El resultado en pantalla es temporal. Ninguna operación liquida una orden, genera saldo, modifica una cita o registra un ingreso. No hay modo de producción.

## Verificación

Ejecuta `npm test`. Las pruebas de contratos sustituyen las respuestas de red y no validan la cuenta del proveedor. Para verificar el acceso externo hacen falta llaves de prueba habilitadas para el método.

[Ambientes de TAYPI](https://docs.taypi.pe/ambientes) · [Firma de TAYPI](https://docs.taypi.pe/seguridad) · [Yape de prueba](https://docs.culqi.com/es/documentacion/pagos-online/tarjetas-de-prueba) · [API de Culqi](https://apidocs.culqi.com/)
