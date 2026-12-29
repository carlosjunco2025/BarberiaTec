# Informe de auditoría defensiva (Fase 27)

Base analizada: rama `carlos` a partir de `0a6c031` (PR #8, Fase 25). Método: lectura del código real, auditoría estática automatizada (`npm run audit:security`) y pruebas automatizadas con datos ficticios. **No se realizaron pruebas de intrusión contra servicios públicos ni contra bases de datos de clientes.**

## Hallazgos corregidos en esta rama

| ID | Riesgo | Ubicación anterior | Corrección |
| --- | --- | --- | --- |
| S-01 | Lecturas dinámicas de `BACKUP_DIR` hacían que Turbopack rastreara todo el proyecto (posible inclusión de `.env`, respaldos y `.local-saas` en el artefacto) | `src/app/plataforma/lanzamiento/page.tsx:15-27` | `turbopackIgnore` en `resolve`, `readdir`, `join`, `stat` y `readFile`; `npm run build` pasa de 4 advertencias a 0 (`7714ed0`) |
| S-02 | `/api/health` solo devolvía `{ ok }`; sin visibilidad de esquema, almacenamiento, HTTPS ni commit | `src/app/api/health/route.ts:1-15` | `healthReport()` filtra valores y devuelve `status`, `mode`, `https`, `commit`, `storage` y `checkedAt` sin URLs ni secretos (`3346587`) |
| S-03 | `requestError` comprobaba `Content-Length`, pero rutas públicas llamaban `req.json()` sin límite ante cuerpos por chunks | `src/server/guard.ts:36-61`, `src/app/api/public/**` | `readJson()` acota bytes leyendo el stream; 413 antes de parsear (`955d105`, `14ef373`, `5bbb190`, `9d63e3f`) |
| S-04 | `DELETE` de `repeatBooking` borraba por hash sin acotar al local | `src/app/api/public/[slug]/appointments/route.ts:31-38` | Verifica `publicAccess(slug)` y filtra por `barbershopId: shop.id` (`5bbb190`) |
| S-05 | `.env.example` y `deploy/production.env.example` incompletos frente a las variables reales | `.env.example`, `deploy/production.env.example` | Inventario completo sin secretos y `ENVIRONMENT.md` (`c39cb9a`, `8dbe723`, `cc7085a`) |
| S-06 | `getSite` no completaba `hidden`, `theme` ni `order` ante un JSON publicado parcial, provocando HTTP 500 al renderizar `site.hidden.includes("gallery")` en `/[slug]/layout.tsx` | `src/lib/site.ts:216-275`, `src/app/[slug]/layout.tsx:77` | Valores por defecto completos y tipados en `defaults`, con regresión en `tests/studio.test.ts` (`7a93c68`, `99007ac`); detectado durante la verificación visual aislada |

## Controles existentes verificados

- **Aislamiento**: `src/lib/admin.ts:5-19` exige cuenta activa y suscripción habilitada; `src/app/api/fotos/[id]/route.ts:8-25` y `src/app/api/recibo/route.ts:5-28` comprueban propiedad del local antes de responder; `src/app/api/public/[slug]/appointments/route.ts:88-113` filtra servicio, barbero, cliente y transacción por `shop.id`.
- **RBAC y proxy**: `src/proxy.ts:5-49` aplica `requestError` a rutas mutantes y restringe `/admin`, `/barbero` y `/plataforma` por rol. Excepciones deliberadas: `/api/auth` (CSRF propio de NextAuth) y `/api/mp/webhook` (webhook externo).
- **Autenticación**: `src/lib/auth.ts:29-84` usa bcrypt, política de contraseñas (`src/lib/password-policy.mjs`), cuota de login, segundo factor y `DeviceAccess`; `callbacks.jwt` revoca sesiones al cambiar contraseña o desactivar al barbero (`src/lib/auth.ts:88-125`).
- **Cuotas y concurrencia**: `src/server/guard.ts:9-24` usa `RequestQuota` con hash de clave; `src/server/saas.ts:51-56` bloquea el local con `FOR UPDATE` antes de reservar o cobrar.
- **Archivos**: `src/server/site-photo.ts:3-34` exige `data:image/webp;base64`, valida magic bytes con `inspectPhoto`, dimensiones, páginas y reescribe con `sharp`; `next.config.ts:41-54` añade `nosniff`, `Referrer-Policy`, CSP y `Permissions-Policy`.
- **Formularios**: esquemas Zod estrictos en captación pública (`src/app/api/public/launch/route.ts:5-13`) y diseño (`src/app/api/admin/diseno/route.ts:19-23`), sin `barbershopId` ni `role` editables desde el cliente.

## Resultado de la auditoría estática

```
npm run audit:security
Auditoría estática: 262 archivos en src · 0 errores · 0 avisos
```

Reglas comprobadas: cobertura del proxy en rutas mutantes, SQL dinámico, `eval`, HTML sin sanitarizar, mass assignment de `barbershopId`/`role`/`commissionAmt`/`priceFinal`, secretos en `NEXT_PUBLIC_*`, cabeceras base, exclusión de `.env`/`.local-saas`/respaldos en `.gitignore` y plantillas sin credenciales reales. `tests/security-audit.test.ts` verifica que las reglas detectan vulnerabilidades inyectadas en un fixture aislado.

## Riesgos abiertos y pendientes de verificación

1. **Bloqueo de despliegue (P0)**: sin inyección segura de `DATABASE_URL` en Netlify no se puede verificar la aplicación completa en internet; ver `docs/DESPLIEGUE.md`.
2. ✅ **Pruebas de integración multiempresa — ejecutadas (P1)**: `scripts/validar-aislado.ts` completó 13/13 pasos sobre PostgreSQL aislado (`trimly_test`, guarda `TRIMLY_VALIDATE_ISOLATED=on`, sin datos reales ni cobros): 5 locales ficticios, rechazo de la sexta plaza por `PilotRun`, Reserva transaccional con `lockShop` + `assertBookable`, anti-duplicado `CONFLICT`, acceso cruzado denegado a barbero/foto/servicio de otro local, ticket y caja cuadrados por S/ 60.00 con comisión S/ 17.75, `renewals()` idempotente y 16 tablas sin referencias huérfanas (`f986299`, `a29d66c`). Respaldo cifrado y restauración verificada sobre `trimly_restore` vacía con recuentos idénticos. Evidencia en `.local-saas/validacion-aislado.json` y `.local-saas/backups-test/restore-verified.json`; detalle en `docs/INFORME-PRUEBAS.md`.
3. **Dependencias de producción (P1, revisadas)**: `npm audit --omit=dev` informó originalmente 4 alertas (1 moderada, 3 altas, 0 críticas). La moderada (`fflate` 0.8.2, bucle infinito al descomprimir ZIP64 malformado; usado en `src/server/xlsx.ts` y `src/lib/customer-sheet.ts`) se resolvió con el parche `0.8.4` (`c464996`), quedando **3 altas** sin actualización compatible dentro de las versiones instaladas: `@auth/core` 0.41.3 y `next-auth` 5.0.0-beta.32 (npm sugiere `next-auth@1.12.1`, cambio mayor regresivo) y `nodemailer` 8.0.11 (sugiere `11.4.1`, cambio mayor). Requiere evaluar la migración de autenticación/correo en la rama correspondiente, sin romper Next.js 16 ni Prisma 5. El árbol completo incluyendo `devDependencies` conserva 9 alertas (2 moderadas, 3 altas, 4 críticas).
4. **Revisión de roles en endpoints nuevos (P2)**: ampliar la matriz documentada de `SUPER_ADMIN`/`OWNER`/`RECEPTION`/`BARBER` con pruebas de integración por endpoint.
