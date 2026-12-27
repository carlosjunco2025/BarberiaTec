# Panel individual de barberos

Accede a `/login` con una cuenta activa de barbero. El panel abre en `/barbero` y usa la hora de Lima. Cada consulta y escritura se vincula al profesional y establecimiento de la sesión.

- **Agenda** muestra turnos, descansos, bloqueos, citas y preferencias de los clientes del día. El barbero puede confirmar una cita propia pendiente antes de su inicio. Gerencia y recepción conservan las operaciones de caja. La vista se actualiza cada 30 segundos mientras esté visible y al recuperar el foco.
- **Ingresos** suma ventas y comisiones generadas por los servicios completados, según su fecha de inicio. Los importes se conservan tal como quedaron al cobrar y no representan pagos de nómina. El CSV excluye los datos de clientes.
- **Estadísticas** muestra el mes seleccionado, la comparación con el mes anterior completo, ventas diarias, servicios más realizados, clientes únicos, ausencias y valoraciones. La asistencia divide los servicios completados entre completados y ausencias.
- **Objetivos** permite guardar metas personales de servicios, ventas y comisión por mes. Cero quita una meta. Los meses anteriores quedan disponibles para consulta.

## Instalación

En Windows, `npm.cmd run saas:local` comprueba el esquema, crea un respaldo antes de añadir la tabla y actualiza el cliente de Prisma si hace falta. Para actualizar una base existente desde la fase 4 fuera del entorno local, verifica el respaldo y aplica una sola vez `npx prisma db execute --schema prisma/schema.prisma --file prisma/barber-goals.sql` antes de iniciar esta versión. Ejecuta `npm run db:generate` durante la preparación del despliegue. Las bases nuevas utilizan el esquema completo. El restaurador admite respaldos previos de 22 tablas y los nuevos de 23.
