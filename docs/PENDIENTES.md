# Pendientes priorizados para lanzamiento

## Estado del backend · cerrado al 100 %

- [x] APIs paginadas de clientes, historial y membresías, con contratos en `docs/API-LISTAS.md`.
- [x] Respaldo por lotes y reintentos, consultas agrupadas, espera de agenda y comprobación breve de la base.
- [x] Compilación, tipos, lint y 158 pruebas funcionales aprobados en la verificación de los cambios.
- [x] Índice de caja de `prisma/indices-caja.sql` aplicado desde el editor SQL, según informó el operador. La aplicación no se comprobó directamente desde esta sesión.
- [x] Auditoría estática reportada por el operador con 270 archivos, 0 errores y 0 avisos.
- [x] **Restauración real completada** — El operador verificó el respaldo por lotes en PostgreSQL 16 temporal con Docker. Los conteos coincidieron. Respaldo `2026-12-29T23-10-48.072Z`, verificación `2026-12-29T23:10:49.413Z`.
- [ ] **Coordinación con Frontend** — Conectar las páginas de clientes y membresías a las nuevas APIs y comprobar su navegación. Las páginas actuales conservan sus consultas anteriores.

La falta de `DIRECT_URL` bloqueó el comando local de Prisma indicado por el operador. El índice se aplicó por el editor SQL, por lo que ese error local no impide cerrar este cambio. No se modificó `.env`.

Los puntos siguientes conservan el seguimiento general del lanzamiento y los resultados históricos.

## P0 — Bloqueantes (requieren decisión o acceso externo)

1. **Conexión segura a PostgreSQL en internet**: Netlify rechazó `DATABASE_URL` como variable general y fallaron los secretos de alcance limitado. No eludir la restricción. Decisión de los socios: autorizar servidor propio (Docker + Caddy, sin costo de suscripción) o confirmar una configuración permitida por el plan gratuito. Ver `docs/DESPLIEGUE.md`.
2. **Verificación del estado real de Neon `trimly-pilotos-pe`**: comprobar esquema y que no haya datos de terceros antes de cualquier migración; no presuponer que sigue con 65 tablas y 0 usuarios.
3. **Datos comerciales y legales del operador**: `BT_COMPANY`, `BT_RUC`, `BT_ADDRESS`, `BT_CONTACT`, `BT_CLAIMS_URL`, `BT_RETENTION` y `BT_LEGAL_APPROVED=v1` están vacíos a propósito; no inventarlos. `npm run preflight` los exige.
4. **Revisión conjunta del PR #9**: `https://github.com/carlosjunco2025/BarberiaTec/pull/9` (`carlos` → `master`) abierto y **sin fusionar**; integrar solo después de que ambos socios lo revisen.

## P1 — Antes de incorporar la primera barbería real

5. **Integración de la rama `feat/public-booking`** (`40d4e6f`, simulador estático, `netlify.toml` y `TRIMLY_PREVIEW`): no está en `carlos` ni en `master`; revisar y decidir si se integra antes de tocar el sitio público.
6. ✅ **Completado — Pruebas de integración sobre base aislada**: `scripts/validar-aislado.ts` ejecutó 13/13 pasos con 5 barberías ficticias, cupo de 5 pilotos, reserva y anti-duplicado, aislamiento cross-tenant, ticket/caja y renovación idempotente; respaldo cifrado y restauración verificada sobre `trimly_restore` vacía. Evidencia en `.local-saas/validacion-aislado.json` y `.local-saas/backups-test/restore-verified.json` (`docs/INFORME-PRUEBAS.md`).
7. **Migración mayor de `next-auth`/`nodemailer` (3 alertas altas en producción)**: `npm audit --omit=dev` se ejecutó; `fflate` se actualizó a 0.8.4 y ya no figura. Quedan `@auth/core` 0.41.3, `next-auth` 5.0.0-beta.32 y `nodemailer` 8.0.11, cuyas correcciones sugeridas son cambios de versión mayor (`next-auth@1.12.1`, `nodemailer@11.4.1`); evaluar compatibilidad con Next.js 16 y Prisma 5 antes de migrar. El árbol con `devDependencies` conserva 9 alertas (2 moderadas, 3 altas, 4 críticas).
8. **Automatizaciones idempotentes en ejecución**: verificar recordatorios, recuperación, vencimientos, alertas de inventario y seguimiento de pilotos con reintentos sobre base aislada, sin envíos ni cobros (ya se comprobó `renewals()` idempotente y el control del día 3 del piloto).
9. **Supervisión y copias periódicas**: programar `npm run backup:daily`, `npm run saas:daily` y comprobación de `/api/health` en el entorno elegido (GitHub Actions o programador gratuito del servidor), documentando límites reales. `/api/health` ya responde correctamente en local.

## P2 — Escalabilidad y producto

10. ✅ **Completado — Mediciones de rendimiento (Fase 28)**: `scripts/medir-rendimiento.ts` registró p50/p95, consultas por petición (7 lectura / 14 reserva), RSS y tamaño de base con 5/50/100/500 locales ficticios; 67 archivos JS / 1987 KB de bundle estático. Evidencia en `.local-saas/rendimiento-aislado.json`. Sin índices adicionales hasta que `EXPLAIN ANALYZE` los justifique.
11. ✅ **Completado — Verificación visual (Fase 30)**: seis plantillas en 320, 390, 768 y 1440 px (24 capturas sin datos privados en `.local-saas/capturas/`), 6 rutas y 7 subpáginas con HTTP 200, 0 errores de consola y evidencia consolidada por `scripts/verificar-visual.mjs` en `.local-saas/verificacion-visual.json`.
12. **Matriz de permisos por endpoint**: ampliar `docs/AUDITORIA-SEGURIDAD.md` con pruebas de integración para `SUPER_ADMIN`, `OWNER`, `RECEPTION` y `BARBER`.
13. **Pool de conexiones serverless**: fijar parámetros de Prisma según el pooler elegido y medir arranque en frío antes de hablar de capacidad.
