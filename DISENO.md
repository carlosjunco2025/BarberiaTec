# Diseño web y notificaciones

En **Administración → Diseño web**, el propietario puede combinar un diseño con su color, logotipo y fotografías. Al guardar un borrador, la vista previa se abre en otra pestaña con la sesión del propietario. Los enlaces a otras páginas apuntan al sitio publicado. El borrador se comparte entre los administradores autorizados de la misma barbería. Un control de versión impide sobrescribir los cambios de otra ventana.

Se admiten imágenes JPEG, PNG y WebP de hasta 12 MB cada una. El navegador las reduce y el servidor las vuelve a codificar como WebP sin metadatos. El límite por solicitud es de 8 MB tras la conversión. Para galerías grandes, guarda en varios pasos. Las imágenes publicadas se pueden almacenar en caché hasta cinco minutos.

**Notificaciones** consulta hasta 200 citas de los últimos 30 días y productos con existencias iguales o inferiores al mínimo. Las cancelaciones sustituyen al aviso de reserva de la misma cita y retiran el recordatorio. Las citas cerradas salen del listado. Se actualiza cada 30 segundos mientras la pestaña sea visible y al recuperar el foco. El estado leído se guarda por usuario y barbería. Recepción solo ve avisos de citas. No se envían mensajes externos.

## Actualización

En Windows, con las dependencias instaladas, `npm.cmd run saas:local` prepara las tablas locales si faltan. Para una instalación nueva se usa el esquema completo de Prisma.

Para una base existente fuera del entorno local, detén las escrituras y verifica el respaldo. Instala las dependencias bloqueadas con `npm ci` y genera Prisma con `npm run db:generate`. Aplica una sola vez `npx prisma db execute --schema prisma/schema.prisma --file prisma/studio.sql` en el esquema de la aplicación antes de desplegar esta versión. Omite ese paso si las tres tablas ya existen. El proxy inverso debe aceptar solicitudes de hasta 8 MB en `/api/admin/diseno`. Los respaldos nuevos incluyen el diseño, las fotos y las lecturas. La restauración admite respaldos anteriores de 14, 18 y 21 tablas.

## Automatización de citas

Al actualizar una base existente desde la fase 3, verifica el respaldo y aplica una sola vez `npx prisma db execute --schema prisma/schema.prisma --file prisma/automation.sql` antes del despliegue. Genera el cliente con `npm run db:generate`. En instalaciones locales de Windows, `npm.cmd run saas:local` comprueba la tabla y prepara el respaldo antes de añadirla.

En **Configuración → Automatización de citas**, cada propietario puede activar la confirmación automática de nuevas reservas online. Por defecto quedan pendientes. El servidor comprueba el horario y los posibles conflictos en ambos modos.

Las solicitudes pendientes para las próximas 24 h aparecen en **Por confirmar**. Para reservas confirmadas, **Recordatorios** muestra la ventana vigente de 24 h o 2 h según la configuración. Una nueva ventana crea un aviso independiente. Se puede preparar el mensaje de WhatsApp y revisarlo antes de enviarlo. Las citas que terminan sin cierre aparecen en **Por cerrar** durante 24 h. No se registran cobros, cancelaciones ni ausencias automáticas.

Los avisos se calculan al consultar el panel, sin procesos de pago. Las notificaciones de escritorio son opcionales por cuenta, barbería y navegador. Solo se anuncian novedades con la sesión abierta y el permiso concedido. El navegador puede suspender las pestañas en segundo plano. La primera carga muestra los avisos actuales sin emitir avisos del sistema.

En **Mi cita**, las reservas futuras activas se actualizan mientras la página está visible. Al importar el archivo de calendario, los clientes compatibles pueden mostrar alarmas 24 h y 2 h antes si todavía son futuras. El archivo no se sincroniza después de la descarga.
