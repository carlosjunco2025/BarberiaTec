# Propuesta de integración para Carlos y Esteban

## Punto de partida

La rama feat/public-booking publicada en c369264 incluye master (4e93be7) y carlos (46e2461). La comparación al preparar esta propuesta dio 19 commits adicionales frente a master y 25 frente a carlos. No cubre cambios locales de otros equipos. El piloto de fase 10 se revisará aparte.

## Revisión propuesta

1. Carlos confirma si tiene modificaciones locales pendientes. Cada uno conserva sus cambios en su propia rama. Para revisar sin tocar un directorio en uso, desde el repositorio ejecuta `git fetch origin` y `git worktree add --detach ../BarberiaTec-revision c369264`. Para comprobar el piloto usa el commit de fase 10 cuando esté compartido.
2. En la copia nueva usa Node 22 actualizado, `npm.cmd ci`, `npm.cmd run db:generate`, `npm.cmd test` y una base de prueba independiente. No reutilices credenciales, puertos ocupados ni la carpeta .local-saas del otro equipo.
3. Antes de integrar vuelve a ejecutar `git rev-list --left-right --count origin/master...origin/feat/public-booking`. Si la primera cifra ha cambiado, revisad los nuevos commits en una rama de integración separada. Conservad la historia sin forzar pushes.
4. Propuesta de revisión en GitHub desde feat/public-booking hacia master. Carlos revisa reservas móviles, catálogo, carrito, contacto y horarios. Esteban revisa permisos, aislamiento, recuperación, suscripciones y métricas. Ambos revisan Prisma, cambios de contrato y compatibilidad de instalaciones anteriores.
5. Aceptar solo tras probar alta por invitación, cita online, rechazo de doble turno, reapertura del carrito, cobro de prueba y restauración en una base vacía. La fase 10 añade comprobaciones de cola, permisos cruzados, QR e instalación móvil. No utilizar operaciones reales en la revisión.
6. Antes de actualizar un servidor, registrar el commit anterior y conservar un respaldo verificado con su clave separada. Si falla la actualización, detener escrituras y validar la versión anterior con una copia independiente antes de cambiar la conexión. No restaurar encima de datos activos.

## Coordinación posterior

Ramas cortas por funcionalidad desde la base revisada. Carlos lideraría la experiencia pública, Esteban la plataforma y la operación comercial. Acordar los cambios compartidos antes de editar el esquema, el contrato de reservas o la navegación. La propuesta no crea ramas, no solicita una fusión y no envía mensajes.
