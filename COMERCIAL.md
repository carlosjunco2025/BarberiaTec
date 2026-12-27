# BarberiaTec | Preparación comercial

## En este ordenador
En PowerShell, dentro de la carpeta del proyecto, ejecuta npm.cmd run saas:local. Usa una sola ventana. La primera vez introduce el correo central y una contraseña única de al menos 16 caracteres y hasta 72 bytes. Al aparecer Ready abre http://127.0.0.1:3311/login y entra a /plataforma. Ctrl+C detiene la web. Si PostgreSQL ya estaba abierto, seguirá activo. Conserva .local-saas en privado. Contiene claves, datos y copias.

Consulta INTEGRACION-CARLOS.md y PILOTO.md para el alcance de cada versión.

## Probar el paquete
Clona la rama feat/public-booking o extrae el ZIP en una carpeta nueva. No sobrescribas la instalación abierta. En Windows x64 con Node y npm ejecuta npm.cmd ci, npm.cmd run db:generate y npm.cmd run saas:local desde esa carpeta, con la otra instancia del puerto 3311 detenida y el puerto 55449 libre. Esta instalación crea otra base. Antes de actualizar datos existentes, haz y verifica una copia restaurable y conserva las claves. Consulta OPERACION.md y SAAS.md. En una base SaaS ya inicializada ejecuta npm.cmd run saas:guard antes de servir la nueva versión.

## Antes de aceptar clientes
- Configura un dominio HTTPS, PostgreSQL privado, secretos y copias externas con restauración de prueba. Define el mismo origen HTTPS en AUTH_URL, NEXTAUTH_URL y NEXT_PUBLIC_APP_URL. Usa deploy/production.env.example sin subir valores al repositorio. Configura CENTRAL_TOTP_SECRET con npm.cmd run saas:mfa en una consola privada. Comprueba el acceso y la recuperación.
- Completa los datos BT_ del titular, contacto, retención y reclamaciones. Revisa /legal y los procesos reales con asesoría local antes de indicar BT_LEGAL_APPROVED=v1. Consulta [ANPD](https://www.gob.pe/institucion/anpd/normas-legales/6554453-n-016-2024-jus) e [Indecopi](https://consumidor.gob.pe/2025/11/21/tulibro/).
- Configura BT_MAIL_MODE=smtp y los campos SMTP_ en el servidor. Prueba verificación y recuperación con una cuenta controlada. Activa BT_RENEWAL_MAIL=on solo si deseas avisos. Mantén SAAS_SIGNUP=off hasta completar las pruebas.
- El arranque local desactiva pagos y correo externo. Para pruebas de integración usa un entorno separado, MP_MODE=sandbox, credenciales de prueba MP_ACCESS_TOKEN, MP_COLLECTOR_ID y MP_WEBHOOK_SECRET y eventos de pago en /api/mp/webhook por HTTPS. Verifica pagos, duplicados y devoluciones antes de autorizar producción. MP_MODE=live y MP_ENABLE_LIVE=yes habilitan cobros reales. Consulta [Checkout Pro](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro/create-payment-preference) y [Webhooks](https://www.mercadopago.com.pe/developers/es/docs/your-integrations/notifications/webhooks).
- Ejecuta npm.cmd run preflight y revisa /api/health y /plataforma. Prueba alta, reserva, renovación y copia restaurada. Revisa precios, impuestos y emisión de comprobantes antes de vender.

Se verificaron flujos locales con datos simulados. La instalación limpia con npm ci se verificó en Windows. Quedan por validar el entorno público, el correo entregado y el proveedor de pagos.
