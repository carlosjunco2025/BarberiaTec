# BarberiaTec · Piloto de fase 10

## Mostrar la demo sin cuentas

Abre public/demo/index.html directamente o visita [la demo local](http://127.0.0.1:3311/demo/index.html). Es una página autónoma. Se puede compartir como archivo o servir como index.html en un alojamiento estático HTTPS ya disponible. Publica únicamente ese archivo. No incluye credenciales, datos de clientes, reservas persistentes, conexiones externas ni pagos. La agenda y los importes son ejemplos.

## Revisar el producto completo en Windows

1. Desde la raíz, en una copia nueva con Node 22 actualizado, ejecuta `npm.cmd ci`, `npm.cmd run db:generate` y `npm.cmd run saas:local`. La primera instalación pide una cuenta central. Solo una instalación por los puertos 3311 y 55449.
2. En una instalación previa cierra el servidor y conserva las claves locales aparte. El arranque local realiza un respaldo antes de aplicar prisma/walk.sql y otro después. No uses db seed sobre datos existentes.
3. Abre la portada en ventana privada para probar un alta. En el panel del propietario usa Activación y QR para publicar un servicio, un barbero y sus horarios. La dirección de reservas es /{slug}/reservar.
4. En **Sin cita** el propietario abre la cola. Descarga el QR y muestra una copia solo en recepción. El enlace contiene un código en el fragmento. Cualquiera con una copia puede pedir turno, incluso fuera del local. Si se comparte por error, renueva el QR y reemplaza el impreso. Las direcciones 127.0.0.1 y localhost solo sirven en el mismo ordenador.
5. El cliente elige servicio, sin datos personales. Guarda su navegador y pestaña para ver el llamado. El identificador aleatorio vive en el almacenamiento local del navegador. No usar un dispositivo compartido por varios clientes sin separar las sesiones. Se permite un turno activo por navegador y local, cinco por día y una espera de hasta 50 personas. No hay comprobación física de presencia.
6. Recepción llama en orden, marca atendido o retira. La cola se actualiza cada 15 segundos y empieza otra numeración a medianoche de Lima. Al cambiar la apertura o renovar el QR se purgan turnos anteriores. Cerrar impide altas y permite terminar los turnos pendientes. El equipo comprueba la agenda antes de llamar y registra la venta por separado en Caja. No se envían mensajes automáticos.
7. La instalación móvil usa el menú de la portada o la opción del navegador en HTTPS o localhost. Abre el panel según la sesión. Sin conexión solo se presenta una página informativa en la siguiente navegación. Nunca se encolan reservas o pagos para reenviarlos.

## Aceptación en una copia de prueba

- Ejecuta `npm test`, `npx eslint src tests` y `npm run build`. Revisa la portada, el carrito desde un producto, la disponibilidad y una reserva desde un móvil.
- Crea dos negocios de prueba. Confirma que el segundo no ve la agenda ni puede cambiar servicios o turnos del primero. En dos navegadores solicita turnos, intenta repetir la solicitud y comprueba el orden, retiro y cierre. Verifica que la caja y la agenda sigan intactas.
- Para recuperación local, usa BT_MAIL_MODE=preview solo con localhost, en una instancia de pruebas independiente. Solicita recuperación con un correo ficticio, lee la captura privada en .local-saas/mail y cambia la contraseña. El mismo código no debe servir dos veces. No publiques esos archivos. Para la cuenta central consulta scripts/recover.ts.
- Genera un respaldo con `npm run backup`. Prepara en PostgreSQL una base vacía independiente, con el esquema de esta revisión. Configura RESTORE_DATABASE_URL hacia esa base distinta y BACKUP_KEY con la clave correspondiente. Usa `npm run restore -- ruta/al/archivo.btbackup`. Verifica conteos, turnos y acceso en la copia antes de plantear una recuperación. El respaldo no sustituye la copia externa.
- Desde la raíz valida `docker compose -f deploy/compose.yaml config --no-env-resolution --quiet`. Es validación de configuración, no prueba de ejecución de contenedores.

## Servidor completo

No exponer Next en desarrollo ni la base local. La demo autónoma permite enseñar el flujo mientras se prepara el alojamiento. Para operación real consulta COMERCIAL.md y OPERACION.md. En un servidor separado, parte de deploy/production.env.example y configura secretos distintos de los de desarrollo, PostgreSQL privado, URL pública HTTPS, zona America/Lima, correo, copias externas, segundo factor y datos reales del operador. No declares una revisión legal que no se ha hecho. Para actualizar desde fase 9 detén las escrituras, verifica una copia restaurable y aplica una sola vez prisma/walk.sql a la base correcta. Regenera Prisma, compila y ejecuta npm run preflight antes de arrancar. Verifica /api/health, el dominio y la recuperación. Mantén los simuladores y pasarelas de pago apagados. El piloto no incluye hosting, DNS, cobros reales ni mensajería oficial.
