# Pull Request hacia `master` (sin fusionar)

No hay CLI de GitHub (`gh`) ni token de API en este equipo, por lo que el PR debe abrirse manualmente desde:

https://github.com/carlosjunco2025/BarberiaTec/compare/master...carlos?expand=1

**Título sugerido**: `Fase 26-27: preparación de despliegue, supervisión y refuerzos de seguridad en carlos`

**Base**: `master` · **Comparar**: `carlos` · **No fusionar** hasta revisión de ambos socios.

## Descripción sugerida

```markdown
Trabajo realizado en la rama `carlos` sobre `0a6c031` (PR #8, Fase 25),
sin modificar `master` ni `feat/public-booking`, sin force push y con
presupuesto S/ 0.

### Cambios de código
- Build sin advertencias: `turbopackIgnore` en lecturas de respaldos de
  `src/app/plataforma/lanzamiento/page.tsx` (4 → 0 advertencias).
- `/api/health`: informe de esquema, almacenamiento, HTTPS y commit sin
  URLs, secretos ni datos de clientes (`src/server/health.ts`).
- Límite real del cuerpo JSON por bytes ante envíos por chunks
  (`readJson` en `src/server/guard.ts`) aplicado a reserva pública,
  captación pública y depósitos simulados.
- Borrado del recordatorio de reserva pública acotado al `barbershopId`.
- Auditoría estática repetible (`npm run audit:security`) con reglas de
  cobertura del proxy, mass assignment, SQL dinámico y secretos públicos.

### Pruebas
- `npm test`: 34 archivos / 158 pruebas aprobadas (149 → 158).
- `npm run lint`, `npm run build` (0 advertencias), `npm run audit:security`
  (0 errores, 0 avisos), `npm run db:generate`: correctos.
- Ver `docs/INFORME-PRUEBAS.md` para resultados y pruebas pendientes.

### Documentación
- `ENVIRONMENT.md`, `.env.example`, `deploy/production.env.example`.
- `docs/ARQUITECTURA.md`, `docs/AUDITORIA-SEGURIDAD.md`,
  `docs/DESPLIEGUE.md`, `docs/INFORME-PRUEBAS.md`, `docs/PENDIENTES.md`.

### Bloqueos y decisiones
- Netlify bloqueó la inyección segura de `DATABASE_URL`; el simulador
  estático permanece sin cambios y la aplicación completa no se ha
  verificado en internet.
- Pendiente revisar la integración de `feat/public-booking`
  (`TRIMLY_PREVIEW`) y las 10 alertas de `npm audit`.
- No se han habilitado altas abiertas, cobros reales ni envíos a clientes.
```
