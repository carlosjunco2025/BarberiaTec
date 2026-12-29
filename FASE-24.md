# Primeras 50 barberías

## Revisión privada
En el equipo de desarrollo usa npm run saas:local. Entra como administración central a /plataforma/fundadores. La campaña nace apagada. Usa /plataforma/ventas para importar una lista autorizada, asignarla, agendar visitas y preparar propuestas. Revisa el enlace del QR antes de compartirlo. Una dirección local no sirve para clientes externos.

Para otra instalación de prueba aislada usa deploy/preview.yaml con Docker Compose. Crea un .env.preview ignorado por Git con PREVIEW_DB_KEY y PREVIEW_SECRET (cada uno generado por separado con node -p "require('crypto').randomBytes(32).toString('hex')"), PREVIEW_EMAIL y PREVIEW_PASSWORD de prueba. Ejecuta docker compose --env-file .env.preview -f deploy/preview.yaml up --build. Solo se publica en 127.0.0.1:3313. Utiliza datos ficticios. No comparte la base ni las claves de producción.

## Comercialización
1. Verifica planes y asientos. Con S/ 20 de descuento base, los planes de S/ 49, 79 y 99 quedan en 29, 49 y 69. Desde S/ 79 se aplica 1,5 veces el descuento. Revisa la fecha de cierre y los cupos antes de habilitar la campaña.
2. El primer pago confirmado cuenta como alta. Las órdenes reservan temporalmente hasta 24 horas o el cierre, lo que llegue antes. Resuelve las marcadas en revisión para liberar o confirmar esas plazas. El beneficio dura 12 meses. Los referidos válidos suman 15 días al recomendante, con tope de 10 premios.
3. Configura BT_YAPE_QR y BT_PLIN_QR con el contenido autorizado de cada QR. Comprueba el destinatario desde otro dispositivo. Contrasta importe y operación con la billetera antes de aprobar. Una captura por sí sola no acredita el ingreso.
4. En Ventas usa Presentar, Imagen PNG o Propuesta PDF. El envío de mensajes es manual. Publica testimonios solo con permiso y evidencia. Registra gasto real y revisa métricas de conversión por vendedor. Los indicadores históricos son orientativos.

## Antes de habilitar el registro público
Parte de deploy/production.env.example con credenciales exclusivas. Utiliza un alojamiento apto para actividad comercial y una base PostgreSQL independiente. No habilites consumo facturable automático. Ajusta BT_DB_BUDGET_MB a la cuota disponible. La alerta al 80 % no corta el consumo. Revisa además almacenamiento de copias, transferencia y cómputo en el proveedor.
Verifica los datos comerciales y legales, HTTPS con deploy/Caddyfile, el segundo factor y npm run preflight. Revisa /api/health. Mantén SAAS_SIGNUP apagado hasta validar una reserva y una renovación de prueba. El servicio backup de deploy/compose.yaml guarda copias cifradas. Conserva una copia fuera del servidor y la clave aparte. Ensaya cada mes node scripts/backup.mjs --restore ARCHIVO con RESTORE_DATABASE_URL apuntando exclusivamente a un esquema vacío preparado con la misma versión. Nunca uses la base activa como destino.
