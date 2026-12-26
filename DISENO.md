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

## Fase 11 · Colecciones

En **Diseño web → Plantillas** prueba Obsidian, Urban, Nordic, Heritage, Neon y Executive. Los tres estilos anteriores siguen en «Diseños anteriores». Cada plantilla propone un color y conserva el texto propio. Puedes cambiar el color después. El panel de vista en vivo permite probar la portada en 390, 768 y 1366 px, ampliarla y comprobar menús y carrusel. Usa la vista privada del borrador para salir de la simulación. Sus enlaces llevan a la web publicada.

- Inicio permite publicar Obsidian y Urban. Equipo añade Nordic, Heritage, tipografías y orden de secciones. Estudio añade Neon, Executive, movimiento dinámico y la opción de ocultar la firma del pie. Los controles se validan en el servidor. Se usa el nombre del plan. Los planes sin identificar reciben los permisos de Inicio. Cambiar de plan conserva la web publicada y limita las ediciones siguientes.
- En Portada puedes indicar una URL HTTPS directa de vídeo compatible con el navegador. Usa material propio con alojamiento autorizado. Las fotos sirven de respaldo. No se contrata alojamiento ni se suben vídeos a terceros.
- En Secciones usa las flechas para ordenar y las casillas para mostrar u ocultar. El orden no elimina las páginas de catálogo ni de reservas.
- Historial conserva hasta cinco diseños sustituidos en la edición de cada local. Recuperar modifica el editor. Publicar requiere confirmación. Los activos históricos permanecen privados salvo que también se usen en la versión pública. Las copias en caché de archivos publicados pueden durar cinco minutos.
- No se necesita migración de tablas. Conserva una copia de la base antes del despliegue.

### Dominio propio opcional

Para Estudio, el operador puede definir `BT_SHOP_DOMAINS=barberia.example=filo-norte,otra.example=otro-local` en el servidor. Verifica primero la titularidad, DNS, certificado TLS y el encabezado Host del proxy. El servidor deriva la raíz del dominio a la ruta pública del local si su suscripción está activa. Esta opción no registra dominios, no emite certificados y no elimina el slug. Mantén los paneles y la autenticación en el dominio principal.

## Controles de edición y fotos

La colección clásica incluye Estudio, Editorial y Panorámico. Las nueve composiciones proponen un orden inicial al elegirlas. Las secciones ocultas se respetan. Equipo y Estudio pueden conservar su orden personalizado o aplicar el sugerido. Las barras de portada avanzan automáticamente si hay varias fotos y el movimiento está activado. Toca la barra activa para pausar o reanudar, u otra para cambiar de foto. La preferencia del sistema de reducir el movimiento desactiva el avance.

**Deshacer y Rehacer** conservan hasta 20 cambios mientras editas. **Restablecer** recupera el último estado guardado, incluido un borrador si lo hubiera. Se puede deshacer. Guardar, publicar o descartar inicia un historial de edición nuevo. **Restablecer secciones** aplica el orden de la plantilla y muestra todos los bloques sin modificar las fotos ni los textos. Ninguna de estas acciones publica por sí sola.

Se admiten fotos fijas JPG, JPEG, PNG y WebP de hasta 12 MB, 32 megapíxeles y 10 000 píxeles por lado en el navegador. Se comprueba el tipo, extensión y cabecera antes de abrirlas. El navegador envía WebP y el servidor limita cada petición a 8 MB, valida la estructura del archivo, decodifica y vuelve a codificar sin conservar metadatos. Solo se guardan las imágenes procesadas. El editor admite hasta 30 solicitudes de guardado por minuto y local. Las URL HTTPS de contenido externo son enlaces independientes de la subida de archivos.
