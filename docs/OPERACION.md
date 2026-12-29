# Operación y continuidad

## Recursos y disponibilidad

`deploy/compose.yaml` establece límites iniciales de 1 GiB y 1 CPU para la web, 256 MiB y 0,5 CPU para renovaciones y 512 MiB y 0,5 CPU para respaldos. `deploy/trimly.yaml` limita PostgreSQL a 768 MiB y 1 CPU. El Compose local usa esos mismos límites para PostgreSQL. Son valores iniciales para una instalación pequeña. Reserva memoria para el sistema y ajusta según las mediciones, especialmente porque el respaldo lógico carga datos en memoria.

La web comprueba `/api/health` y PostgreSQL usa `pg_isready` donde se ejecuta en Compose. El estado de salud de Docker permite detectar fallos, pero por sí solo no reinicia un contenedor que sigue ejecutándose. Supervisa también la antigüedad de los respaldos y la salida de los procesos diarios.

## Monitor externo

1. Cuando exista un dominio público, crea una cuenta en [UptimeRobot](https://uptimerobot.com/free-uptime-monitoring/).
2. En **Add New Monitor**, elige **HTTP(S)** e introduce `https://TU-DOMINIO/api/health`. Asigna un nombre reconocible y selecciona el intervalo gratuito disponible.
3. Añade el correo del responsable como contacto de alertas. Para avisos al celular, instala la [aplicación móvil](https://uptimerobot.com/mobile-app/), inicia sesión y permite las notificaciones.
4. Comprueba la recepción de avisos desde el panel. El plan gratuito consultado ofrece revisiones cada cinco minutos. Consulta las condiciones vigentes antes de contratar servicios adicionales.

## Copias fuera del servidor

El servicio `backup` de Compose realiza una copia al iniciar y espera 24 horas entre intentos. Para una instalación sin ese servicio, el siguiente ejemplo de cron ejecuta una copia diaria y la copia a un destino remoto ya configurado con `rclone`. Ajusta las rutas y el nombre del remoto al servidor. El entorno de producción debe estar disponible en la ruta indicada y el usuario de cron debe poder escribir el registro.

```cron
15 3 * * * cd /srv/trimly && (node --env-file=.env.production scripts/backup.mjs && rclone copy /var/lib/trimly/backups remoto:trimly-backups --include '*.btbackup') >> /var/log/trimly-backup.log 2>&1
```

Configura `BACKUP_DIR` como `/var/lib/trimly/backups` en ese entorno o adapta la ruta de copia. No programes este ejemplo si ya existe otro proceso diario para la misma base. La copia remota no elimina archivos del destino. Verifica periódicamente la fecha de la última copia remota y conserva la clave de respaldo por separado según `OPERACION.md` en la raíz.

## Ensayo de restauración

Prepara una base PostgreSQL aislada, vacía y con el esquema de la versión del respaldo. Configura `RESTORE_DATABASE_URL` hacia esa base y conserva la configuración necesaria para abrir el archivo. Ejecuta `node --env-file=.env.production scripts/backup.mjs --restore /ruta/copia.btbackup` desde el proyecto, verificando antes el destino. El programa exige tablas vacías y compara recuentos. Revisa después citas, saldos y otros datos representativos. No uses la base de producción como destino del ensayo.
