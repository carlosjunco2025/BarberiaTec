**Versión SaaS** · Consulta SAAS.md para la inicialización y los respaldos ampliados.

# BarberiaTec · Operación y despliegue

Actualización del 24 de diciembre de 2026. La plataforma incorpora cuatro tablas adicionales. No se aplicaron migraciones a la base original.

## Abrir en el ordenador

En Documents/GitHub/BarberiaTec, con PostgreSQL disponible y .env local configurado, usa npm.cmd run dev y abre http://localhost:3000/login. La ampliación invalida las sesiones previas. En una carpeta nueva, ejecuta primero npm.cmd ci y npm.cmd run db:generate. Usa npm.cmd run db:push solo para inicializar una base nueva y vacía. Reserva db:seed para entornos de prueba. Haz una copia antes de cualquier cambio de datos.

## Trabajo diario

- El propietario gestiona productos en Inventario. Establece precio, unidades, umbral de reposición, visibilidad e imagen HTTPS. Edita la cantidad al reponer. Registrar venta descuenta unidades e ingresa el importe en Caja. No vuelvas a registrarlo en Caja. Si otro empleado modificó el stock, recarga la ficha. Tras el cierre diario se bloquean las ventas. Un pedido de WhatsApp no descuenta existencias hasta que registres el cobro.
- En Agenda, usa Preparar recordatorio y revisa el número y texto en WhatsApp antes de enviarlo. El enlace contiene nombre, servicio y hora. Solo al abrirlo se entregan esos datos a WhatsApp. No hay envío automático ni integración de pago. Usa números internacionales. A los móviles peruanos de nueve cifras que empiezan por 9 se les antepone 51.
- Informes permite elegir mes, descargar Excel con cuatro hojas y guardar un PDF desde el diálogo de impresión. Caja usa la fecha de cobro, las citas y comisiones la fecha de atención. La hoja de existencias refleja el inventario al consultar.
- Configuración controla el nombre, el color de acento y la URL HTTPS del logotipo de la web pública. Usa imágenes propias alojadas en un dominio de confianza.
- La cuenta del barbero abre /barbero con sus citas y comisiones por fecha. Recepción administra agenda, clientes y movimientos. El propietario controla cierre, equipo, informes, inventario y configuración. El campo de preferencias del cliente es visible para el barbero asignado.
- Antes de cerrar la caja, registra todos los cobros del día y comprueba el efectivo contado. El cierre no tiene reapertura desde la interfaz. El informe de comisiones no paga a los barberos.

## Acceso

En Mi cuenta, cambia la contraseña usando la actual. Elige entre 12 caracteres y 72 bytes. La aplicación comprueba la vigencia de las sesiones y limita intentos por cuenta y proceso. En despliegues con varias réplicas, aplica también límites compartidos en la entrada.

Para recuperar acceso, el operador verifica primero la identidad por un canal independiente. Desde una terminal privada del servidor y con el entorno correcto, ejecuta npm run recover -- correo@ejemplo.com. Entrega el código por un canal privado al titular. Se introduce en /recuperar, vence a los 15 minutos y deja de funcionar al cambiar la contraseña. No lo incluyas en registros o incidencias. No existe envío por correo configurado.

## Respaldo y restauración

Configura BACKUP_KEY con 32 bytes aleatorios en Base64, independiente de NEXTAUTH_SECRET, y BACKUP_DIR en un directorio privado. Genera cada secreto por separado en una terminal privada con node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))". Guarda una copia de la clave en un gestor de secretos separado. Sin esa clave no se recuperan los archivos. No guardes secretos en Git.

- npm run backup crea y verifica un archivo .btbackup. La copia lógica incluye las 18 tablas de aplicación cuando está inicializado el modo SaaS, con clientes y hashes de cuentas. No incluye .env, estructura SQL, roles de PostgreSQL, imágenes externas ni archivos locales.
- npm run backup:daily hace una copia al iniciar y cada 24 horas mientras el proceso permanece activo. Usa una sola instancia supervisada, revisa los registros y vigila espacio y antigüedad. No borra copias. Replica las copias cifradas fuera del equipo. El servicio backup de Compose utiliza el volumen snapshots. Una copia en ese mismo servidor no cubre la pérdida del equipo.
- Para ensayar una recuperación crea una base independiente con idéntico esquema. Configura RESTORE_DATABASE_URL hacia ese destino y conserva DATABASE_URL del origen. Ejecuta npm run restore -- ruta/al/archivo.btbackup con la clave correcta. El programa exige tablas vacías, usa una transacción y comprueba recuentos. Valida además permisos, citas recientes y saldos antes de usar el destino. La copia carga los registros en memoria y está pensada para volúmenes pequeños.

## Producción

1. Configura un servidor, dominio con DNS, base PostgreSQL independiente accesible por la aplicación, y datos reales de propietario sin credenciales de demostración. Usa zona America/Lima en servidor y puestos de trabajo. Prueba el arranque contra una copia antes de migrar clientes.
2. Crea .env.production fuera del control de versiones, en la raíz, con DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL y NEXT_PUBLIC_APP_URL (mismo origen HTTPS), BACKUP_KEY y BACKUP_DIR. En Docker, localhost dentro del contenedor apunta al contenedor. Usa una dirección de base privada accesible desde él. No publiques el puerto de la base.
3. Ejecuta el control previo con las variables reales del entorno de producción. Para usar el archivo desde el host ejecuta node --env-file=.env.production scripts/preflight.mjs. Corrige cada aviso. Nunca cargues datos de demostración en producción.
4. El archivo deploy/compose.yaml prepara web y backup para una base externa. Comprueba docker compose -f deploy/compose.yaml config -q y después docker compose -f deploy/compose.yaml up -d --build en el servidor preparado. La web se liga a 127.0.0.1:3000. El ejemplo deploy/Caddyfile presupone Caddy en ese host y BARBER_DOMAIN con el nombre de dominio. Verifica HTTPS y que el proxy conserve el host correcto. La compilación requiere acceso a npm y Google Fonts.
5. Comprueba desde el dominio los accesos de cada rol, el ciclo de reserva y cobro, la caja y la restauración en otro destino. Verifica la copia diaria al día siguiente. No se activaron servicios permanentes ni publicación en este ordenador.

## Verificación realizada

Se usó una copia local con PostgreSQL 19 temporal, Next.js 16.5.1 y Edge sin ventana. Se comprobaron ventas simultáneas, restricciones por rol, cambio y recuperación de contraseña, consulta de reservas, turnos, caja, comisiones y formatos de exportación. La restauración recuperó las cantidades de las 14 tablas y rechazó el destino ya ocupado. Se validó la definición Compose sin resolver el entorno. Quedan fuera de la prueba el despliegue real, el motor Docker, la entrega externa de mensajes, la ejecución continua de 24 horas y la base original.
