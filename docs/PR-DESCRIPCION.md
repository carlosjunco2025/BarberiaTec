# Pull Request hacia `master` (sin fusionar)

**PR #9**: https://github.com/carlosjunco2025/BarberiaTec/pull/9 · Estado: `open` · **Base**: `master` · **Cabeza**: `carlos` · **No fusionar** hasta revisión de ambos socios.

**Título real**: `Fase 26-30: preparación de despliegue, validación aislada y refuerzos de seguridad en carlos`

## Descripción del PR

```markdown
Trabajo realizado en la rama `carlos` sobre `0a6c031` (PR #8, Fase 25),
sin modificar `master` ni `feat/public-booking`, sin force push y con
presupuesto S/ 0. No se fusiona hasta revisión conjunta.

### Cambios de código
- Build sin advertencias: `turbopackIgnore` en lecturas de respaldos de
  `src/app/plataforma/lanzamiento/page.tsx` (4 → 0 advertencias).
- `/api/health`: informe de esquema, almacenamiento, HTTPS y commit sin
  URLs, secretos ni datos de clientes (`src/server/health.ts`).
- Límite real del cuerpo JSON por bytes ante envíos por chunks
  (`readJson` en `src/server/guard.ts`) aplicado a reserva pública,
  captación pública y depósitos simulados.
- Borrado del recordatorio de reserva pública acotado al `barbershopId`.
- `getSite` completa `hidden`, `theme` y `order` ante JSON parcial,
  evitando HTTP 500 en `/[slug]/layout.tsx` (S-06).
- Auditoría estática repetible (`npm run audit:security`) con reglas de
  cobertura del proxy, mass assignment, SQL dinámico y secretos públicos.

### Validación ejecutada (datos ficticios, entorno aislado)
- `npm test`: 34 archivos / 159 pruebas aprobadas (149 → 159);
  `npm run lint`, `npm run build` (74 páginas, 0 advertencias),
  `npm run db:generate` y `npm run audit:security` (262 archivos,
  0 errores, 0 avisos): correctos.
- Integración multiempresa en PostgreSQL Docker (`trimly_test`, guarda
  `TRIMLY_VALIDATE_ISOLATED=on`): 13/13 pasos en 5258.41 ms con 5
  locales ficticios, cupo de 5 pilotos, reserva transaccional,
  anti-duplicado, aislamiento cross-tenant, ticket/caja cuadrados,
  `renewals()` idempotente y 16 tablas íntegras.
- Respaldo cifrado y restauración verificada sobre `trimly_restore` vacía
  con recuentos idénticos.
- Rendimiento (`scripts/medir-rendimiento.ts`) con 5/50/100/500 locales:
  lectura p95 33.05/25.62/18.73/22.65 ms, reserva p95
  62.88/44.20/59.51/49.41 ms, 7/14 SQL, RSS 91–105 MB,
  base 10.33–12.88 MB; bundle 67 JS / 1987 KB.
- Verificación visual: 6 plantillas y 7 subpáginas con HTTP 200,
  0 errores de consola y 24 capturas (320/390/768/1440 px) con
  evidencia regenerable en `scripts/verificar-visual.mjs`.
- Detalle completo y pruebas pendientes en `docs/INFORME-PRUEBAS.md`
  y `docs/AUDITORIA-SEGURIDAD.md`.

### Documentación
- `ENVIRONMENT.md`, `.env.example`, `deploy/production.env.example`.
- `docs/ARQUITECTURA.md`, `docs/AUDITORIA-SEGURIDAD.md`,
  `docs/DESPLIEGUE.md`, `docs/INFORME-PRUEBAS.md`, `docs/PENDIENTES.md`.

### Bloqueos y decisiones
- Netlify bloqueó la inyección segura de `DATABASE_URL`; el simulador
  estático permanece sin cambios y la aplicación completa no se ha
  verificado en internet.
- Pendiente revisar la integración de `feat/public-booking`
  (`TRIMLY_PREVIEW`), la migración mayor de `next-auth`/`nodemailer`
  (3 alertas altas en `npm audit --omit=dev`; `fflate` ya corregido) y
  los datos legales del operador exigidos por `npm run preflight`.
- No se han habilitado altas abiertas, cobros reales ni envíos a clientes.
```
