# Informe de pruebas ejecutadas

Fecha: 29 de diciembre de 2026. Equipo: Windows, Node v26.13.0, npm 11.20.0. Rama: `carlos`. Base de partida: `0a6c031` (PR #8, Fase 25). Los resultados son los observados en esta sesión; no se estiman ni inventan cifras de pruebas no ejecutadas.

## Línea base (`0a6c031`)

| Comando | Resultado |
| --- | --- |
| `npm ci` | Correcto; informa 10 vulnerabilidades (3 moderadas, 3 altas, 4 críticas) en el árbol de dependencias |
| `npm run db:generate` | Prisma Client v5.22.0 generado |
| `npm test` | 31 archivos / 149 pruebas aprobadas |
| `npm run lint` | Sin errores ni advertencias |
| `npm run build` | Compilación correcta, 74 páginas, **4 advertencias** de trazado dinámico en `src/app/plataforma/lanzamiento/page.tsx` |
| `npm run preflight` | Fallo esperado en entorno local: `NEXTAUTH_SECRET` de ejemplo, origen no HTTPS, `BACKUP_KEY`/`BACKUP_DIR` y datos del operador pendientes, y "No se pudo verificar la base de datos" (PostgreSQL local no iniciado) |

## Estado final (`carlos`, commits hasta `ad99725`)

| Comando | Resultado |
| --- | --- |
| `npm run db:generate` | Correcto |
| `npm test` | **34 archivos / 158 pruebas aprobadas** (9 pruebas nuevas: 3 de salud, 3 de auditoría estática, 3 de límite de cuerpo) |
| `npm run lint` | Sin errores ni advertencias |
| `npm run build` | **0 advertencias**, 74 páginas generadas |
| `npm run audit:security` | 262 archivos en `src` · 0 errores · 0 avisos |

## Pruebas nuevas y qué cubren

- `tests/health.test.ts`: estado `ok`/`degraded`, presupuesto de almacenamiento, saneamiento de commit y ausencia de secretos/URLs en el informe.
- `tests/security-audit.test.ts`: el árbol actual sin errores; detección de rutas mutantes fuera del proxy, `mass-assignment`, SQL dinámico y `NEXT_PUBLIC_*` con nombre secreto en fixtures aislados.
- `tests/guard-body.test.ts`: rechazo 413 de cuerpos enviados por chunks sin `Content-Length`, JSON válido/inválido y bloqueo 403/415 de origen cruzado y tipo incorrecto.

## Pruebas pendientes (no ejecutadas; no se reportan como aprobadas)

1. **Integración con PostgreSQL aislado**: no había base local disponible en esta sesión. Requiere crear base desechable y ejecutar el recorrido de 5 barberías ficticias, dos altas simultáneas para la última plaza, acceso cruzado a fotos/recibos y verificación de `npm run restore` sobre base vacía.
2. **Rendimiento (Fase 28)**: mediciones reales de p95, consultas por petición, memoria y tamaño de bundle con 5/50/100/500 locales ficticios. **Sin cifras hasta ejecutarse.**
3. **Capturas de escritorio y celular (Fase 30)**: verificación de las seis plantillas en 320, 390, 768 y 1440 px sin datos privados.
4. **Humo HTTP sobre el entorno completo**: `node scripts/trimly-smoke.mjs` contra la aplicación funcional (no contra el simulador estático).
5. **Revisión de dependencias**: `npm audit --omit=dev` para evaluar las 10 vulnerabilidades detectadas por `npm ci`.
