# Pendientes priorizados para lanzamiento

## P0 — Bloqueantes (requieren decisión o acceso externo)

1. **Conexión segura a PostgreSQL en internet**: Netlify rechazó `DATABASE_URL` como variable general y fallaron los secretos de alcance limitado. No eludir la restricción. Decisión de los socios: autorizar servidor propio (Docker + Caddy, sin costo de suscripción) o confirmar una configuración permitida por el plan gratuito. Ver `docs/DESPLIEGUE.md`.
2. **Verificación del estado real de Neon `trimly-pilotos-pe`**: comprobar esquema y que no haya datos de terceros antes de cualquier migración; no presuponer que sigue con 65 tablas y 0 usuarios.
3. **Datos comerciales y legales del operador**: `BT_COMPANY`, `BT_RUC`, `BT_ADDRESS`, `BT_CONTACT`, `BT_CLAIMS_URL`, `BT_RETENTION` y `BT_LEGAL_APPROVED=v1` están vacíos a propósito; no inventarlos. `npm run preflight` los exige.
4. **Revisión conjunta del PR**: integrar `carlos` hacia `master` solo después de que ambos socios revisen; no fusionar automáticamente.

## P1 — Antes de incorporar la primera barbería real

5. **Integración de la rama `feat/public-booking`** (`40d4e6f`, simulador estático, `netlify.toml` y `TRIMLY_PREVIEW`): no está en `carlos` ni en `master`; revisar y decidir si se integra antes de tocar el sitio público.
6. **Pruebas de integración sobre base aislada**: 5 barberías ficticias, recorrido comercial completo de 13 pasos, dos altas simultáneas para la quinta plaza de `PilotRun`, rechazo de una sexta, cross-tenant en fotos/recibos/caja/inventario y ensayo de `npm run restore`.
7. **Vulnerabilidades de dependencias**: revisar las 10 alertas de `npm ci` con `npm audit --omit=dev` y aplicar actualizaciones compatibles con Next.js 16 y Prisma 5.
8. **Automatizaciones idempotentes en ejecución**: verificar recordatorios, recuperación, vencimientos, alertas de inventario y seguimiento de pilotos con reintentos sobre base aislada, sin envíos ni cobros.
9. **Supervisión y copias periódicas**: programar `npm run backup:daily`, `npm run saas:daily` y comprobación de `/api/health` en el entorno elegido (GitHub Actions o programador gratuito del servidor), documentando límites reales.

## P2 — Escalabilidad y producto

10. **Mediciones de rendimiento (Fase 28)**: p95, consultas por petición, memoria y tamaño de JS con 5/50/100/500 locales ficticios; añadir índices compuestos y paginación solo donde `EXPLAIN ANALYZE` lo justifique.
11. **Verificación visual (Fase 30)**: seis plantillas en 320, 390, 768 y 1440 px, con capturas sin datos privados.
12. **Matriz de permisos por endpoint**: ampliar `docs/AUDITORIA-SEGURIDAD.md` con pruebas de integración para `SUPER_ADMIN`, `OWNER`, `RECEPTION` y `BARBER`.
13. **Pool de conexiones serverless**: fijar parámetros de Prisma según el pooler elegido y medir arranque en frío antes de hablar de capacidad.
