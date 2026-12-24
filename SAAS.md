# BarberiaTec SaaS · Guía de operación

## Primera apertura en Windows x64

Desde PowerShell, en la carpeta del proyecto con Node.js y npm instalados, ejecuta

    npm.cmd run saas:local

1. El primer arranque descarga PostgreSQL portátil y prepara una base independiente. Requiere Internet y puede tardar unos minutos. En un ZIP recién extraído instala también las dependencias del proyecto. Se probó con Node 26.15.0.
2. Elige un correo distinto de las cuentas de barbería y una contraseña propia de 16 caracteres como mínimo y 72 bytes como máximo. La contraseña no se muestra al escribir. Esta es la cuenta central. No uses contraseñas de demostración.
3. Abre http://127.0.0.1:3311/login y entra. En /plataforma verás el resumen central. En otra sesión de navegador abre http://127.0.0.1:3311/ para probar el alta de una barbería. El alta pública requiere estar fuera de la sesión central.
4. Mantén abierta la terminal. Cierra con Ctrl+C. Para volver a entrar, repite el mismo comando. No se reinicia la cuenta ni se regenera la contraseña. No lances dos instancias simultáneas.

El modo local utiliza los puertos 3311 y 55449, ligados al equipo. Funciona sin iniciar Docker ni conectar tu PostgreSQL habitual. La carpeta privada .local-saas contiene la base, los respaldos y access.json con las claves locales. No la compartas, borres ni subas a Git. Conserva una copia privada de las claves separada de los respaldos. El ZIP de entrega no incluye los datos o claves de tu equipo. El modo local es para desarrollo y evaluación. No expongas el servidor de desarrollo a Internet.

## Cómo administrar el negocio

- **Central** permite registrar negocios, buscar por nombre, dirección o correo, filtrar por estado, asignar un plan a una barbería anterior, generar órdenes, suspender o reactivar el acceso y programar la baja. Suspender no detiene el calendario. Reactivar no amplía un plazo vencido.
- **Planes** permite crear, editar y retirar ofertas. Se exige un plan publicado como mínimo. Inicio cuesta S/ 49 por dos barberos activos, Equipo S/ 99 por seis y Estudio S/ 179 por veinte. Son propuestas editables. El precio inicial es por local al mes. Todos incluyen el panel completo. Los precios y límites nuevos se aplican a órdenes nuevas. Para una orden abierta que deba cambiar, anúlala y emite otra.
- **Cobros** muestra pagos comunicados, pendientes, pagados y anulados. Comprueba por tu cuenta el ingreso real antes de introducir el importe y la referencia. Se permite registrar un pago verificado sin comunicación previa. Una orden pagada no se procesa dos veces. Cada referencia verificada debe ser única. Una referencia comunicada por un propietario nunca concede acceso por sí sola. Si es incorrecta, anula la orden y genera otra.
- **Actividad** muestra los 150 eventos comerciales más recientes. Los ingresos de suscripciones se contabilizan separados de la caja de los locales. El ingreso recurrente mensual incluye las suscripciones pagadas, vigentes, sin baja programada ni suspensión. El importe cobrado este mes suma pagos verificados por fecha de pago.
- **Propietario** abre /admin, configura el local, añade servicios y barberos y asigna horarios. La web pública vive en /direccion-del-local. En /suscripcion consulta el vencimiento y el historial, genera una orden, comunica el pago, cambia de plan o solicita la baja. Cada cuenta pertenece a un solo local. El administrador central se gestiona por separado, sin entrar en fichas de clientes.
- Las nuevas cuentas disponen de 14 días de prueba. Cinco días antes del vencimiento, el proceso de renovaciones prepara una orden si no hay otra pendiente. Si el plan está retirado o no admite el equipo actual, revisa el local y selecciona otro plan. La baja anula órdenes abiertas y conserva el acceso hasta el final. Una referencia en revisión se resuelve antes de dar de baja.
- Un pago confirmado añade un mes natural. Se conserva el tiempo gratuito pendiente. Si hay tiempo pagado, se transforma proporcionalmente al nuevo precio. El cambio de plazas es inmediato. No se admite reducir el límite por debajo de los barberos activos. Al vencer se deshabilitan las reservas y el panel operativo, pero el propietario puede entrar en /suscripcion. Las citas anteriores no se eliminan ni se cancelan automáticamente.
- El sistema genera órdenes internas. No realiza cargos bancarios, domiciliaciones, conciliación bancaria automática, envíos de correo ni facturación fiscal. No solicites números de tarjeta o claves bancarias en el campo de referencia.

## Incorporar una base anterior o desplegar

Este procedimiento es independiente del modo local. No se ha ejecutado sobre los datos originales.

1. Revisa OPERACION.md. Comprueba el destino de DATABASE_URL, el esquema y los permisos. Haz una copia y ensaya primero en otro entorno. Usa npm ci y npm run db:generate. En una base completamente nueva inicializa el esquema con npm run db:push. En una base anterior compatible, usa directamente el siguiente paso y evita reiniciarla. No ejecutes db:seed en producción.
2. Con la conexión correcta y credenciales privadas temporales en PLATFORM_EMAIL y PLATFORM_PASSWORD, ejecuta npm run saas:init. Carga .env o las variables del proceso. Si usas un archivo privado de producción, ejecuta node --env-file=.env.production --import tsx scripts/platform.ts init. No guardes la contraseña de arranque en Git ni la dejes en el entorno de los servicios. Elimina las variables temporales tras el alta. La inicialización crea el administrador central sin barbería, los tres planes y, si faltan, las cuatro tablas adicionales de prisma/saas.sql. No reemplaza contraseñas existentes. Comprueba el estado de la base si hay tablas parcialmente creadas.
3. Los locales anteriores aparecen como Sin migrar y conservan acceso. En Central asigna un plan con plazas suficientes para iniciar su periodo de prueba. La inicialización no copia los negocios de otra base.
4. Configura SAAS_PAYMENT_INSTRUCTIONS con los pasos de pago que el propietario puede ver. No incluyas secretos. SAAS_SIGNUP=off restringe el alta a la administración central. Antes de abrir el registro público considera verificar los correos mediante un proveedor propio y aplicar límites compartidos. El alta actual no acredita el control del buzón.
5. npm run saas:renew procesa vencimientos próximos una vez. npm run saas:daily repite cada 24 horas. Mantén una instancia de ese proceso. El archivo deploy/compose.yaml declara web, backup y renewals para una base externa. La modalidad local procesa renovaciones y respaldo al arrancar. La solicitud diaria no equivale a un cobro automático.
6. Ejecuta preflight con el entorno previsto, configura HTTPS y una base privada, elimina las credenciales de muestra y verifica restauración. El nuevo respaldo incluye 18 tablas. También se admite el formato anterior de 14 tablas sobre un destino vacío que ya tenga el esquema nuevo. No publiques la copia de pruebas. El dominio, la pasarela y el servidor comercial no se han activado.
