# Informe de pruebas ejecutadas

Fecha: 29 de diciembre de 2026. Equipo: Windows, Node v26.13.0, npm 11.20.0, RAM 5965 MB. Rama: `carlos` (PR #9 abierto hacia `master`, sin fusionar). Base de partida: `0a6c031` (PR #8, Fase 25). Los resultados son los observados en esta sesión; no se estiman ni inventan cifras de pruebas no ejecutadas.

## Línea base (`0a6c031`)

| Comando | Resultado |
| --- | --- |
| `npm ci` | Correcto; informa 10 vulnerabilidades (3 moderadas, 3 altas, 4 críticas) en el árbol de dependencias |
| `npm run db:generate` | Prisma Client v5.22.0 generado |
| `npm test` | 31 archivos / 149 pruebas aprobadas |
| `npm run lint` | Sin errores ni advertencias |
| `npm run build` | Compilación correcta, 74 páginas, **4 advertencias** de trazado dinámico en `src/app/plataforma/lanzamiento/page.tsx` |
| `npm run preflight` | Fallo esperado en entorno local: `NEXTAUTH_SECRET` de ejemplo, origen no HTTPS, `BACKUP_KEY`/`BACKUP_DIR` y datos del operador pendientes, y "No se pudo verificar la base de datos" (PostgreSQL local no iniciado) |

## Estado final (`carlos`, commits hasta `9ece3f9`)

| Comando | Resultado |
| --- | --- |
| `npm run db:generate` | Prisma Client v5.22.0 generado |
| `npm test` | **34 archivos / 159 pruebas aprobadas** (149 → 159: 3 de salud, 3 de auditoría estática, 3 de límite de cuerpo y 1 de regresión de `getSite` con JSON parcial) |
| `npm run lint` | Sin errores ni advertencias |
| `npm run build` | **0 advertencias**, 74 páginas generadas |
| `npm run audit:security` | 262 archivos en `src` · 0 errores · 0 avisos |

Las mediciones de `lint` y `build` se ejecutaron con `NODE_OPTIONS=--max-old-space-size=1536` / `2048` respectivamente porque el equipo dispone de 5965 MB RAM y `wsl --shutdown` antes de compilar evita agotar el límite de memoria virtual.

## Pruebas nuevas y qué cubren

- `tests/health.test.ts`: estado `ok`/`degraded`, presupuesto de almacenamiento, saneamiento de commit y ausencia de secretos/URLs en el informe.
- `tests/security-audit.test.ts`: el árbol actual sin errores; detección de rutas mutantes fuera del proxy, `mass-assignment`, SQL dinámico y `NEXT_PUBLIC_*` con nombre secreto en fixtures aislados.
- `tests/guard-body.test.ts`: rechazo 413 de cuerpos enviados por chunks sin `Content-Length`, JSON válido/inválido y bloqueo 403/415 de origen cruzado y tipo incorrecto.
- `tests/studio.test.ts` (regresión añadida en `7a93c68`): `getSite` completa `hidden`, `theme` y `order` cuando el JSON publicado es parcial, evitando el `TypeError` al renderizar `site.hidden.includes("gallery")`.

## Validación comercial sobre PostgreSQL aislado

Entorno descartable: Docker `postgres:16` (`trimly-aislado`) en `127.0.0.1:5433`, bases `trimly_test` y `trimly_restore`, credenciales aleatorias en `.env.test` (gitignored). Ningún dato real, cobro ni envío. Guarda de entorno: `TRIMLY_VALIDATE_ISOLATED=on`, loopback y nombre de base con `test`/`restore`.

- **`scripts/validar-aislado.ts` → 13/13 pasos en 5258.41 ms** (`f986299`, evidencia `.local-saas/validacion-aislado.json`, regenerada tras incluir el paso 13 dentro del propio JSON): 5 locales ficticios con prueba de 14 días; sexta plaza rechazada por la regla de 5 pilotos; 5 propietarios/barberos/horarios con descanso 13:00–14:00; catálogo, sitio y foto privada por local; acceso público y bloqueo/reactivación por suspensión; 16 horarios libres para `2026-12-30`; reserva transaccional con `lockShop` + `assertBookable`; anti-duplicado `CONFLICT`; aislamiento cross-tenant de barbero, foto y servicio; ticket de servicio + producto por S/ 60.00 con comisión S/ 17.75 y cierre cuadrado sin diferencia; lealtad, reseña, lista de espera, soporte y control del día 3; `renewals()` ejecutado dos veces con 1 orden abierta y 0 cobros; integridad de 16 tablas verificada.
- **Respaldo cifrado y restauración real** (`scripts/backup.mjs`): respaldo generado y verificado (`2026-12-29T18-50-29.678Z.btbackup`) y restaurado sobre `trimly_restore` vacía tras `prisma db push`; «Restauración verificada» con los mismos recuentos en todas las tablas y el mismo `stamp` en `.local-saas/backups-test/restore-verified.json`.
- **`scripts/medir-rendimiento.ts`** (`e61944b`, evidencia `.local-saas/rendimiento-aislado.json`): 25 lecturas y 15 reservas por escala, con `globalThis.prisma` y registro de eventos `query`.

| Locales ficticios | Lectura p50 / p95 | Reserva p50 / p95 | SQL por lectura / reserva | RSS | Base |
| --- | --- | --- | --- | --- | --- |
| 5 | 17.08 / 33.05 ms | 37.96 / 62.88 ms | 7 / 14 | 91 MB | 10.33 MB |
| 50 | 16.30 / 25.62 ms | 36.65 / 44.20 ms | 7 / 14 | 96 MB | 10.49 MB |
| 100 | 15.37 / 18.73 ms | 36.00 / 59.51 ms | 7 / 14 | 97 MB | 10.84 MB |
| 500 | 18.15 / 22.65 ms | 38.28 / 49.41 ms | 7 / 14 | 105 MB | 12.88 MB |

Bundle estático compilado: 67 archivos JS / 1987 KB. Detalle completo (máximos, iteraciones y fecha) en `.local-saas/rendimiento-aislado.json`.

## Humo HTTP y verificación visual aislada

- `GET /api/health` sobre `next start -p 3311` con `.env.test`: `{"ok":true,"status":"ok","mode":"production","https":false,"preview":false,"commit":"unknown","storage":{"sizeMb":10.3,"budgetMb":500,"withinBudget":true}}`.
- `scripts/semilla-visual.ts` (`737d819`) siembra 6 locales ficticios, uno por plantilla (`obsidian`, `urban`, `nordic`, `heritage`, `neon`, `executive`).
- Las 6 rutas `/plantilla-<theme>` devolvieron **HTTP 200** con `data-theme="<theme>"` y el título ficticio correspondiente; las 7 subpáginas de `/plantilla-obsidian` (`/servicios`, `/reservar`, `/barberos`, `/productos`, `/contacto`, `/cola`, `/membresias`) devolvieron **HTTP 200**. El navegador integrado registró **0 errores de consola** en las 6 plantillas y en `/reservar`.
- **24 capturas** (6 plantillas × 320, 390, 768 y 1440 px de ancho, 900 px de alto) sin datos privados en `.local-saas/capturas/`, con tamaños de archivo distintos entre plantillas y anchos, verificadas contra páginas de error descartadas durante la sesión.
- `scripts/verificar-visual.mjs` (`9ece3f9`) regenera `.local-saas/verificacion-visual.json` con estados HTTP, marcadores `data-theme`, dimensiones y bytes de cada PNG, y estado de `/api/health`.
- Defecto real detectado y corregido en esta verificación: `getSite` no completaba `hidden` ni `theme` ante JSON parcial y el layout fallaba con HTTP 500 (`src/app/[slug]/layout.tsx:77`); corregido en `7a93c68` con prueba de regresión.

## Pruebas pendientes (no ejecutadas; no se reportan como aprobadas)

1. **Humo HTTP sobre el entorno completo en internet**: `node scripts/trimly-smoke.mjs` contra la aplicación funcional (no contra el simulador estático). Bloqueado por Netlify; ver `docs/DESPLIEGUE.md`.
2. **`npm run preflight` en producción**: exige `NEXTAUTH_SECRET`, HTTPS, `BACKUP_KEY`/`BACKUP_DIR` y datos del operador; no se completaron a propósito.
3. **Migración mayor de autenticación/correo**: `npm audit --omit=dev` se ejecutó y pasó de 4 alertas en producción (1 moderada, 3 altas) a **3 altas** tras actualizar `fflate` 0.8.2 → 0.8.4 (`c464996`). Permanecen `@auth/core` 0.41.3, `next-auth` 5.0.0-beta.32 y `nodemailer` 8.0.11: npm solo ofrece cambios de versión mayor (`next-auth@1.12.1`, `nodemailer@11.4.1`) y no se aplicaron sin evaluar compatibilidad. El árbol total con `devDependencies` informa 9 alertas (2 moderadas, 3 altas, 4 críticas). Tras el parche: `npm test` 34/159, `npm run lint`, `npm run db:generate`, `npm run build` (74 páginas, 0 advertencias) y `npm run audit:security` (0 errores, 0 avisos) correctos; evidencia en `.local-saas/audit-deps.json`.
