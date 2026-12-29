# Base de datos de Trimly

`prisma/schema.prisma` describe el esquema completo para instalaciones nuevas. Los SQL sueltos de la tabla son ampliaciones históricas para bases ya existentes. No forman una cadena de migraciones de Prisma y varios requieren tablas creadas por otros archivos. No los ejecutes sobre una instalación nueva creada desde el esquema completo. `indices-consultas.sql` es una ampliación independiente para bases existentes.

## Archivos históricos

| Archivo | Contenido principal |
| --- | --- |
| `automation.sql` | Preferencias de reserva en `BookingPolicy`. |
| `barber-goals.sql` | Metas de barberos en `BarberGoal`. |
| `checkout.sql` | Datos de atención y venta en `Barber` y `Appointment`, y `RepeatBooking`. |
| `growth.sql` | Activaciones y referencias en `Activation`. |
| `launch.sql` | Casos de soporte y métricas diarias en `SupportCase` y `LaunchDay`. |
| `loyalty.sql` | Reglas de recompensas, promociones, movimientos y contactos de campaña. |
| `memberships.sql` | Planes, pases, pagos, usos, registros de corte, permisos de fotos y ausencias. |
| `operations.sql` | Capacidad y servicio de la cola, insumos, dosis y movimientos. |
| `payment-lab.sql` | Políticas, pagos y eventos de prueba. |
| `pilot.sql` | Prospectos, factores de cuenta y dispositivos. |
| `retention.sql` | Automatización, depósitos de citas y trabajos de recuperación. |
| `saas.sql` | Planes comerciales, suscripciones, órdenes y eventos de plataforma. |
| `sales.sql` | Fundadores, recompensas, campañas, cotizaciones, vales, contacto, historias y atribución. |
| `studio.sql` | Ediciones del sitio, recursos y lectura de avisos. |
| `subscriptions.sql` | Importe automático y créditos de suscripción. Requiere `Subscription`. |
| `trimly.sql` | Registro de pruebas piloto en `PilotRun`. |
| `walk.sql` | Puestos y turnos sin cita en `WalkInDesk` y `WalkIn`. |

## Instalación limpia

1. Instala PostgreSQL 16 y crea una base vacía destinada a la instalación. Configura `DATABASE_URL` para la aplicación y `DIRECT_URL` para la conexión directa utilizada por Prisma al migrar. En una instalación local sin pooler pueden apuntar a la misma base.
2. Instala las dependencias con `npm ci` y genera el cliente con `npm run db:generate`.
3. Genera el SQL desde el esquema versionado con `npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script`. Guarda la salida en un archivo UTF-8, por ejemplo `schema-inicial.sql`. En PowerShell 7 puedes redirigir la salida con `> schema-inicial.sql`.
4. Revisa el SQL y aplícalo una sola vez a la base vacía con `psql --set ON_ERROR_STOP=on --file schema-inicial.sql`. Configura la conexión de `psql` al destino correspondiente antes de ejecutarlo.
5. Comprueba que la aplicación inicia y que `/api/health` devuelve el estado esperado. La carga de datos de prueba es opcional y debe hacerse solo en una base de pruebas.

Para una base existente, prepara y revisa un cambio incremental a partir de su estado real. No apliques el SQL inicial ni ejecutes `db:push` sobre datos existentes como procedimiento de actualización. Conserva una copia antes de aplicar cambios.

## Conexiones e índices

`DATABASE_URL` admite los parámetros de conexión de Prisma, incluidos `connection_limit`, `pool_timeout` y `connect_timeout`. Ajusta sus valores al límite del proveedor y al número de instancias. Si usas un pooler, configura `DIRECT_URL` con el endpoint directo para las operaciones de migración.

El esquema ya contiene índices de citas por barbería y fecha y de turnos por barbería y día. Se añaden índices de barberos por barbería y estado activo y de servicios por barbería y visibilidad. Para bases existentes, `indices-consultas.sql` contiene las dos instrucciones incrementales. Ejecútalas por separado, fuera de una transacción, durante una ventana acordada y después de verificar el destino.
