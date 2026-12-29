# Trimly · Primeras cinco barberías

## Prueba local

Inicia con `npm.cmd run saas:local`. Abre http://127.0.0.1:3311. Las cuentas, enlaces, claves de sesión y membresías existentes se conservan. La dirección de este equipo no sirve para clientes externos.

1. Como administrador central, crea una barbería de prueba o selecciona una con prueba vigente. En /plataforma/pilotos pulsa **Incorporar al piloto**. Solo se admiten cinco seguimientos abiertos y un ingreso por barbería. La fecha de vencimiento de la suscripción no se altera.
2. Como propietario, abre /admin/inicio. Completa marca, servicio, profesional, horario y disponibilidad. Instala Trimly desde el menú del navegador si lo permite. Para trabajar necesitas conexión. El modo sin red ofrece una página informativa sin almacenar fichas ni pagos.
3. Realiza una reserva de demostración y completa una atención. Verifica la caja de esa barbería. La métrica de pagos del piloto corresponde a la suscripción del negocio, no al ticket del cliente.
4. Días 1, 3, 7, 12 y 14 desde el inicio de la prueba. Revisa la puesta en marcha, la primera reserva, la primera atención, la opinión y la decisión de continuar. Registra el contacto después de hablar. No se envían mensajes automáticos. La vista central recoge el último hito registrado y cuenta citas creadas durante el intervalo de seguimiento.
5. Las opiniones y errores van a Crecimiento → soporte. Evita nombres de clientes, fotos privadas y datos bancarios. Archivar libera una plaza y conserva la cuenta. El pago, la campaña de Fundadores y el piloto son independientes.

## Entorno público independiente

La configuración requiere un servidor autorizado, dirección DNS, puertos 80 y 443 accesibles y capacidad de almacenamiento. No crea cuentas, compra dominios ni contrata infraestructura. Si no dispones de estos recursos sin coste, conserva la demostración local.

- Usa un servidor dedicado al entorno real, sin la base de demostración. Copia deploy/production.env.example a .env.production en la raíz. Define AUTH_URL, NEXTAUTH_URL y NEXT_PUBLIC_APP_URL con el mismo origen HTTPS. Define TRIMLY_DOMAIN sin protocolo y TRIMLY_DB_KEY con 32 bytes aleatorios en hexadecimal en el entorno privado de Compose. No incluyas secretos en Git. La variante trimly.yaml reemplaza DATABASE_URL en los servicios con la base interna. Elige claves independientes para sesiones, segundo factor y respaldos. Mantén SAAS_SIGNUP, BT_MAIL_MODE y MP_MODE desactivados para altas manuales.
- Completa datos reales del operador, políticas, contacto y revisión de condiciones. Para la conciliación manual configura instrucciones y el contenido autorizado de los QR de Yape o Plin. Verifica el titular con un segundo dispositivo. No aceptes capturas como prueba suficiente. Coteja importe, referencia y abono efectivo antes de confirmar en Cobros.
- Para la instalación inicial exporta temporalmente PLATFORM_EMAIL y PLATFORM_PASSWORD solo en la consola privada. Utiliza una clave única de 16 caracteres como mínimo con una mayúscula y un número, hasta 72 bytes. Ejecuta desde la raíz:

```sh
docker compose -f deploy/compose.yaml -f deploy/trimly.yaml config --quiet
docker compose -f deploy/compose.yaml -f deploy/trimly.yaml run --rm --build init
```

Retira las variables temporales y comprueba la configuración antes de abrir el servicio. El inicializador rechaza bases con tablas. Para actualizar una instalación existente de fase 24 respalda primero y aplica prisma/trimly.sql una sola vez sobre la base correspondiente. En desarrollo local el proceso es automático.

```sh
docker compose -f deploy/compose.yaml -f deploy/trimly.yaml run --rm --build web npm run preflight
docker compose -f deploy/compose.yaml -f deploy/trimly.yaml up -d --build
```

- Ejecuta `node scripts/trimly-smoke.mjs https://TU-DOMINIO` desde otra conexión. Verifica además el certificado, la instalación en Android y iPhone, los permisos, una reserva, un cobro autorizado y la atención de soporte. Las pruebas locales no sustituyen estos pasos.
- Vigila /plataforma/lanzamiento y /plataforma/pilotos. El sondeo funciona con la página abierta. La alerta al 80 % del presupuesto de PostgreSQL es informativa. Vigila también disco, copias y transferencia. Conserva una copia cifrada fuera del servidor, guarda la clave separada y ensaya una restauración aislada.
