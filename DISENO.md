# Diseño web y notificaciones

En **Administración → Diseño web**, el propietario puede combinar un diseño con su color, logotipo y fotografías. Al guardar un borrador, la vista previa se abre en otra pestaña con la sesión del propietario. Los enlaces a otras páginas apuntan al sitio publicado. El borrador se comparte entre los administradores autorizados de la misma barbería. Un control de versión impide sobrescribir los cambios de otra ventana.

Se admiten imágenes JPEG, PNG y WebP de hasta 12 MB cada una. El navegador las reduce y el servidor las vuelve a codificar como WebP sin metadatos. El límite por solicitud es de 8 MB tras la conversión. Para galerías grandes, guarda en varios pasos. Las imágenes publicadas se pueden almacenar en caché hasta cinco minutos.

**Notificaciones** consulta hasta 200 citas de los últimos 30 días y productos con existencias iguales o inferiores al mínimo. Las cancelaciones sustituyen al aviso de reserva de la misma cita. Se actualiza cada 30 segundos mientras la pestaña sea visible y al recuperar el foco. El estado leído se guarda por usuario y barbería. Recepción solo ve avisos de citas. No se envían mensajes externos.

## Actualización

En Windows, con las dependencias instaladas, `npm.cmd run saas:local` prepara las tablas locales si faltan. Para una instalación nueva se usa el esquema completo de Prisma.

Para una base existente fuera del entorno local, detén las escrituras y verifica el respaldo. Instala las dependencias bloqueadas con `npm ci` y genera Prisma con `npm run db:generate`. Aplica una sola vez `npx prisma db execute --schema prisma/schema.prisma --file prisma/studio.sql` en el esquema de la aplicación antes de desplegar esta versión. Omite ese paso si las tres tablas ya existen. El proxy inverso debe aceptar solicitudes de hasta 8 MB en `/api/admin/diseno`. Los respaldos nuevos incluyen el diseño, las fotos y las lecturas. La restauración admite respaldos anteriores de 14 y 18 tablas.
