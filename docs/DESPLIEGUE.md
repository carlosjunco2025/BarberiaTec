# Instalación, despliegue, respaldos y límites gratuitos

## Instalación limpia y reproducible (entorno propio aislado)

```bash
git clone https://github.com/carlosjunco2025/BarberiaTec.git Trimly
cd Trimly
git switch carlos
npm ci
npm run db:generate
cp .env.example .env.local           # completar en terminal privada, nunca en Git
npm test
npm run lint
npm run build
npm run audit:security
```

Node verificado: v26.13.0; npm 11.20.0; Next.js 16.5.1; Prisma 5.22.0. La compilación genera 74 páginas estáticas/dinámicas **sin advertencias de Turbopack**.

### Base de datos

- **Instalación nueva**: crear base PostgreSQL independiente, configurar `DATABASE_URL` (pooler en producción serverless) y `DIRECT_URL` (directa para migraciones), y aplicar el esquema con `prisma migrate deploy` o el SQL vigente de `prisma/`.
- **Instalación ya poblada**: **no** ejecutar `db:push`, `db:seed`, `migrate reset` ni borrar tablas. Revisar `OPERACION.md` y aplicar únicamente los parches de esquema documentados (`prisma/retention.sql`, `prisma/trimly.sql`) y `npm run saas:guard`.
- **Creación de la cuenta central**: exportar `PLATFORM_EMAIL` y `PLATFORM_PASSWORD` solo en la consola privada, ejecutar `npm run saas:init` y retirar ambas variables inmediatamente (`TRIMLY.md`, `ENVIRONMENT.md`).

### Puesta en marcha

- **Local de desarrollo**: `npm run saas:local` (puerto 3311, claves y correos de vista previa locales).
- **Servidor propio con HTTPS**: `deploy/compose.yaml` o `deploy/trimly.yaml` con `deploy/Caddyfile`, `BACKUP_DIR` privado y base no expuesta pública.
- **Antes de abrir al público**: `npm run preflight` debe terminar sin errores; `SAAS_SIGNUP=off`, `BT_MAIL_MODE=off`, `MP_MODE=off`, `BT_PERU_SANDBOX=off`; verificar `/api/health` y segundo factor.

## Estado del despliegue en Netlify / Neon

- `https://trimly-pilotos-pe.netlify.app/` publica únicamente el **simulador estático**; no probar rutas privadas del SaaS contra ese sitio.
- El proyecto de Neon `trimly-pilotos-pe` se preparó con 65 tablas, 3 planes y 0 usuarios (según `PROMPT-CARLOS.md` de `feat/public-booking`). **No asumir que sigue vacío**: verificar antes de cualquier operación.
- Bloqueo actual: Netlify rechazó `DATABASE_URL` como variable general y los secretos de alcance limitado fallaron. No se intentó eludir ni se pidieron claves. Para continuar sin gasto se requiere autorización de los dos socios para usar un servidor propio (Docker + Caddy) o que el plan gratuito permita inyectar el secreto con alcance de servidor.

## Respaldos, restauración de ensayo y reversión

1. **Copia cifrada**: configurar `BACKUP_KEY` (32 bytes Base64 independiente) y `BACKUP_DIR` privado; ejecutar `npm run backup` (o `npm run backup:daily`). El archivo `.btbackup` usa AES-256-GCM y se verifica tras escribirse (`scripts/backup.mjs:82-100`).
2. **Copia fuera del servidor**: conservar un ejemplar en otro medio; sin `BACKUP_KEY` no se puede descifrar.
3. **Ensayo mensual en base independiente**: crear base vacía con el mismo esquema, definir `RESTORE_DATABASE_URL` hacia **solo** esa base y ejecutar `npm run restore -- BACKUP_DIR/archivo.btbackup`. El programa exige tablas vacías, usa transacción y compara recuentos; al terminar escribe `restore-verified.json` para `/plataforma/lanzamiento`.
4. **Reversión ante fallo**: fijar el commit anterior con `git revert` o reimplementar ese commit en `carlos`, reconstruir y desplegar esa versión; **no** restaurar una copia encima de datos activos. Si el fallo es de base, detener escrituras, conservar la copia actual y restaurar solo en una base aislada antes de promoverla.
5. **Supervisión**: consultar `/api/health` (`status`, `schemaReady`, `storage.withinBudget`, `commit`); `BT_DB_BUDGET_MB` solo genera alerta, **no** corta el consumo facturable.

## Estimación de límites del plan gratuito (sin cifras inventadas)

No se ejecutaron pruebas de cuota contra las cuentas reales de Netlify o Neon; los límites exactos de storage, conexiones, ancho de banda y ejecución cambian por proveedor y deben confirmarse en el panel de cada cuenta antes de publicar. Lo que sí está verificado en este repositorio:

| Recurso | Evidencia local | Riesgo para 5 → 50 locales |
| --- | --- | --- |
| Base de datos | 61 modelos Prisma, `BT_DB_BUDGET_MB=500` como techo declarado, `/api/health` mide `pg_database_size` | Crecimiento por fotos (`siteAsset.webp` y `cutPhoto` en base), eventos y cuotas; requiere medición con datos ficticios |
| Conexiones | `src/lib/prisma.ts` usa singleton; en serverless puede haber múltiples instancias | Usar pooler de Neon; medir p95 antes de afirmar capacidad |
| Funciones serverless | 74 rutas compiladas; `sharp` y `nodemailer` en `serverExternalPackages` | Tiempo de arranque en frío y tamaño del bundle; pendiente medir |
| Copias | Respaldos cifrados en `BACKUP_DIR`, fuera de Git y del build | El archivo carga tablas en memoria: adecuado para volúmenes pequeños; vigilar tamaño al crecer |
| Correo y pagos | `BT_MAIL_MODE=off`, `MP_MODE=off` en piloto | Sin gastos ni envíos a clientes reales |

**Decisión de lanzamiento**: con el bloqueo actual no se puede incorporar la primera barbería en internet de forma segura; sí se puede avanzar con la validación local aislada y preparar el entorno propio sin costo adicional.

## Publicación de la fase 29

Antes de desplegar esta versión, aplicar `prisma/site-publication.sql`, `prisma/site-publication-date.sql`, `prisma/site-maintenance.sql` y `prisma/site-asset-storage.sql` sobre una copia de ensayo y verificar el resultado. Los parches agregan la revisión, la fecha, el modo de mantenimiento y los metadatos de almacenamiento. Generar Prisma con `npm run db:generate` y compilar. La operación en producción requiere autorización del operador y un respaldo verificado. Consultar [ALMACENAMIENTO.md](./ALMACENAMIENTO.md).

Ver [FASE-29.md](./FASE-29.md) para el alcance pendiente y [PORTABILIDAD.md](./PORTABILIDAD.md) para transferir diseños.
