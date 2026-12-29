# Arquitectura de Trimly

## Diagrama de despliegue y límites de confianza

```mermaid
flowchart LR
  subgraph Cliente
    M[Ruta pública /slug en móvil]
    P[Panel /admin o /barbero]
    C[Central /plataforma]
  end
  subgraph Borde
    TLS[HTTPS: Caddy o Netlify]
    PR[src/proxy.ts: origen, tamaño, tipo y rol]
  end
  subgraph Next[Next.js 16 App Router · Node]
    APIP[API pública: reservas, disponibilidad, cola, captación]
    APIA[API autenticada: admin y barbero]
    APIC[API central: plataforma y webhook MP]
    SRV[src/server: reglas, cuotas, 2FA, automatizaciones]
    AUTH[NextAuth v5 JWT + DeviceAccess]
  end
  subgraph Datos
    PG[(PostgreSQL / Neon: 61 modelos Prisma)]
    BK[(BACKUP_DIR: copias cifradas .btbackup)]
  end
  M --> TLS --> PR --> APIP --> SRV
  P --> TLS --> PR --> APIA --> AUTH --> SRV
  C --> TLS --> PR --> APIC --> AUTH --> SRV
  SRV --> PG
  BK -. cifrado con BACKUP_KEY .-> SRV
```

## Aislamiento multiempresa

- El `barbershopId` de las operaciones internas proviene de la sesión (`src/lib/auth.ts` → `src/lib/admin.ts` → `requireAdmin()`), nunca del cuerpo ni de la consulta.
- Las rutas públicas resuelven el local por `slug` desde la URL (`src/server/saas.ts` → `publicAccess(slug)`); cada consulta de servicio, barbero, cita o depósito filtra por `barbershopId: shop.id`.
- El administrador central (`SUPER_ADMIN`, `barbershopId: null`) requiere segundo factor fuera de loopback y TOTP individual en `/cuenta`.
- Los recursos privados (`src/app/api/fotos/[id]/route.ts`, `src/app/api/recibo/route.ts`) verifican pertenencia al local antes de servir bytes y responden con `private, no-store`.

## Capas de control verificadas

| Capa | Implementación | Archivo |
| --- | --- | --- |
| Origen y tamaño de petición | `requestError` + `readJson` (límite real por chunks) | `src/server/guard.ts`, `src/proxy.ts` |
| Autenticación y sesión | Credenciales bcrypt, JWT con `credentialVersion` y `deviceId`, revocación | `src/lib/auth.ts`, `src/server/factors.ts` |
| Segundo factor | TOTP individual y central con código de un solo uso | `src/lib/auth.ts`, `src/server/guard.ts` |
| Cuotas | Tabla `RequestQuota` por clave y ventana | `src/server/guard.ts` |
| Concurrencia | `lockShop` (`SELECT ... FOR UPDATE`) en transacciones | `src/server/saas.ts` |
| Validación | Esquemas Zod; imágenes verificadas con `sharp` y `inspectPhoto` | `src/app/api/**`, `src/server/site-photo.ts` |
| Cabeceras | `poweredByHeader: false`, CSP, `nosniff`, `no-referrer`, `no-store` en rutas privadas | `next.config.ts` |
| Supervisión | `/api/health` con estado de esquema, tamaño de base y commit | `src/app/api/health/route.ts`, `src/server/health.ts` |

## Opciones de alojamiento sin costo adicional

1. **VPS / Docker propio (recomendado para actividad comercial)**: `deploy/compose.yaml` o `deploy/trimly.yaml` con Caddy HTTPS, PostgreSQL privado y copias cifradas en `BACKUP_DIR`. No depende de secretos de alcance restringido de terceros.
2. **Netlify + Neon (bloqueado actualmente)**: el simulador estático sigue publicado; la inyección segura de `DATABASE_URL` quedó rechazada por el plan gratuito. Ver `ENVIRONMENT.md` y `docs/DESPLIEGUE.md`.

## Despliegue reproducible

- Node 26 (verificado), Prisma 5.22, Next.js 16.5.1.
- Artefacto sin trazado de archivos privados: `src/app/plataforma/lanzamiento/page.tsx` usa `turbopackIgnore` en las lecturas de respaldos; `npm run build` termina sin advertencias.
- Migraciones: sobre una base nueva usar el esquema Prisma; sobre instalaciones existentes aplicar `prisma/retention.sql`, `prisma/trimly.sql` y `npm run saas:guard` según `OPERACION.md`. **Nunca** `db:push`, `db:seed` ni `reset` sobre datos activos.
