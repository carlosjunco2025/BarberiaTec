# Inventario de variables de entorno (sin secretos)

Referencia: `.env.example` y `deploy/production.env.example`. **Ningún valor real debe aparecer en Git, capturas, logs ni chat.**

## Claves secretas (solo servidor, alcance mínimo)

| Variable | Uso | Generación / regla |
| --- | --- | --- |
| `DATABASE_URL` | Conexión de la aplicación a PostgreSQL; en serverless debe apuntar al pooler (Neon pooled / PgBouncer) | Nunca en `NEXT_PUBLIC_*`; distinta por entorno |
| `DIRECT_URL` | Conexión directa para migraciones (`prisma migrate deploy`), sin pooler | Opcional en local; obligatoria si se migran bases gestionadas |
| `RESTORE_DATABASE_URL` | Destino vacío aislado para ensayar `npm run restore` | Apunta **solo** a una base de prueba con el mismo esquema |
| `NEXTAUTH_SECRET` | Firma de sesiones JWT, códigos de verificación y recuperación; `src/lib/auth.ts`, `src/server/mail.ts`, `src/server/factors.ts` | ≥ 32 bytes aleatorios; `npm run preflight` rechaza el valor de ejemplo |
| `AUTH_SECRET` | Alias usado por `src/server/factors.ts` y `src/server/member-card.ts` | Si se define, debe ser **idéntico** a `NEXTAUTH_SECRET` |
| `CENTRAL_TOTP_SECRET` | Segundo factor central TOTP (`src/server/guard.ts`) | Base32 ≥ 32 caracteres `[A-Z2-7]`; único por entorno |
| `BACKUP_KEY` | Cifrado AES de respaldos (`scripts/backup.mjs`) | 32 bytes aleatorios en Base64; **independiente** de `NEXTAUTH_SECRET` |
| `SMTP_PASSWORD` | Envío de correo transaccional cuando `BT_MAIL_MODE=smtp` | Solo si se habilita SMTP; piloto permanece `off` |
| `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` | Mercado Pago (desactivado en piloto) | No configurar sin autorización de cobros reales |
| `TAYPI_SECRET_KEY`, `CULQI_SECRET_KEY` | Laboratorio peruano de pagos (`BT_PERU_SANDBOX=on`) | `preflight` exige retirarlas en producción |
| `PLATFORM_EMAIL`, `PLATFORM_PASSWORD` | Inicialización única de la administración central (`saas:init`) | Solo en consola privada; retirar después de crear la cuenta |

## Configuración de dominio y límites (no secretos, solo servidor)

| Variable | Valor de ejemplo | Descripción |
| --- | --- | --- |
| `NEXTAUTH_URL` | `https://app.example.com` | Origen canónico HTTPS; debe coincidir con `AUTH_URL` y `NEXT_PUBLIC_APP_URL` |
| `AUTH_URL` | `https://app.example.com` | Origen de Auth.js |
| `NEXT_PUBLIC_APP_URL` | `https://app.example.com` | Única variable pública; se usa en metadatos, sitemap y enlaces |
| `TRIMLY_DOMAIN` | `trimly.example.com` | Dominio sin protocolo para `deploy/trimly.yaml` (Caddy) |
| `TRIMLY_COMMIT` | `0a6c031` | Hash del despliegue para `/api/health`; opcional |
| `TRIMLY_PREVIEW` | `off` / `on` | Solo existe en la rama `feat/public-booking`; modo simulador |
| `BACKUP_DIR` | `/data/backups` | Directorio privado de copias cifradas; excluido de Git y del build |
| `BT_DB_BUDGET_MB` | `500` | Techo declarado de base de datos para alertas; **no** limita el gasto del proveedor |
| `BT_SHOP_DOMAINS` | `barberia.example=slug` | Mapeo opcional Host → local verificado (`DISENO.md`) |
| `SAAS_SIGNUP` | `off` | Cierra altas públicas; mantener `off` en piloto |
| `SAAS_PAYMENT_INSTRUCTIONS` | texto | Instrucciones de renovación manual |
| `BT_DEPOSIT_DEMO` | `0` | Activa adelantos simulados **solo** fuera de producción |
| `BT_MAIL_MODE` | `off` | `off` / `preview` (solo loopback) / `smtp` |
| `BT_RENEWAL_MAIL` | `off` | Avisos de renovación por correo |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_FROM` | — | Configuración SMTP sin contraseña |
| `MP_MODE`, `MP_ENABLE_LIVE`, `MP_COLLECTOR_ID` | `off`, `no` | Cobros reales desactivados por defecto |
| `BT_PERU_SANDBOX`, `TAYPI_PUBLIC_KEY`, `CULQI_PUBLIC_KEY` | `off` | Laboratorio de pruebas; claves públicas no son secretas pero se mantienen apagadas |
| `BT_COMPANY`, `BT_RUC`, `BT_ADDRESS`, `BT_CONTACT`, `BT_CLAIMS_URL`, `BT_RETENTION`, `BT_LEGAL_APPROVED` | — | Identidad y condiciones del operador; exigidas por `preflight` antes de cobrar |
| `BT_YAPE_QR`, `BT_PLIN_QR` | — | Contenido QR autorizado por billetera; vacío desactiva la opción externa |

## Reglas de separación de entornos

- **Desarrollo**: `.env` local, base local (`scripts/local.mjs`), `BT_MAIL_MODE=preview`, `BT_DEPOSIT_DEMO=1`, claves generadas por equipo, nunca compartidas.
- **Pruebas aisladas**: base desechable, `TRIMLY_DOMAIN` propio, datos ficticios, sin envío a clientes ni cobros.
- **Producción**: base independiente, `SAAS_SIGNUP=off`, `BT_MAIL_MODE=off`, `MP_MODE=off`, `BT_PERU_SANDBOX=off`, `PLATFORM_PASSWORD` retirada tras `saas:init`, `npm run preflight` sin errores.

## Bloqueo externo conocido

En el plan gratuito de Netlify, la inyección de `DATABASE_URL` como variable general de alcance fue rechazada y los intentos de secreto de alcance limitado fallaron. No se intentó eludir esa restricción ni se pidieron claves. Mientras persista, la aplicación completa se verifica en un entorno propio aislado y `https://trimly-pilotos-pe.netlify.app/` permanece como simulador estático.
