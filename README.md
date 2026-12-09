# Barber SaaS (Don Filo demo)

Sistema web SaaS para barberías (multi-tenant) construido con Next.js (App Router) + TypeScript.

## Stack

- Next.js 14+ (App Router), TypeScript
- Tailwind CSS (tema oscuro barbería: carbón/dorado/crema)
- Prisma ORM + PostgreSQL
- Auth.js (NextAuth v5, Credentials) con roles
- Zod, date-fns, TanStack Query (instalado), Recharts/FullCalendar (instalados para extender UI)

## Requisitos

- Node.js 18+
- Docker (para PostgreSQL local)

## Instalación (4 comandos / flujo recomendado)

1. Instalar dependencias

```bash
npm install
```

2. Levantar base de datos (Docker)

```bash
docker compose up -d
```

3. Configurar variables de entorno

Copia `.env.example` a `.env` y ajusta si es necesario. Por defecto usa el Postgres de Docker.

```bash
cp .env.example .env
```

4. Migrar y seedear (desarrollo)

```bash
npx prisma db push
npx prisma db seed
```

5. Ejecutar en desarrollo

```bash
npm run dev
```

App: http://localhost:3000

## Usuarios demo (seed)

- Owner: `owner@donfilo.pe` / `Barber123!`
- Barbero: `barbero@donfilo.pe` / `Barber123!`

Barbería demo pública: http://localhost:3000/don-filo

## Scripts útiles

- `npm run dev` - desarrollo
- `npm run build` - build producción
- `npm run start` - iniciar build
- `npm run db:push` - Prisma db push
- `npm run db:seed` - seed
- `npm test` - tests (Vitest, incluye tests del motor de disponibilidad)

## Notas importantes

- **Multi-tenant**: rutas públicas por slug `/[slug]`. Los datos se filtran por `barbershopId`.
- **Motor de disponibilidad**: calcula slots (30 min) restando horario, descansos, bloqueos y citas no canceladas; valida duración del servicio y evita dobles reservas con verificación transaccional (409 si hay conflicto).
- **Mock / pendiente (no productivo todavía)**:
  - Pagos online (Yape/Plin/Tarjeta): solo estructura/modelo/UI a extender.
  - Envío real por API de WhatsApp: se genera link `wa.me` con mensaje prellenado.
  - Algunas pantallas admin/barbero están como **estructura/base** (esqueletos) y deben completarse con CRUDs, calendario FullCalendar, dashboards Recharts, etc.
- **Zona horaria**: lógica en servidor usa fechas ISO; ajustar a `America/Lima` en UI/formatos según se extienda.

## Despliegue sugerido (producción)

- **Vercel** (frontend/Next.js) + **Neon** o **Supabase** (PostgreSQL).
- Configura `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `NEXT_PUBLIC_APP_URL`.
- Ejecuta migraciones con `prisma migrate deploy` en el pipeline.

## Estructura (resumen)

- `src/app` - rutas App Router (público `[slug]`, admin, barbero, login, APIs)
- `src/server/availability.ts` - motor de disponibilidad
- `src/lib` - prisma, auth
- `prisma/schema.prisma`, `prisma/seed.ts`
- `tests/` - Vitest

## Próximos pasos recomendados

1. Completar CRUDs admin (servicios/productos/barberos/horarios) y agenda con FullCalendar.
2. Dashboard con Recharts (ingresos, top servicios, ocupación).
3. Integrar WhatsApp Business API y pasarela de pagos real.
4. Añadir rate limiting y hardening en endpoints públicos.
5. Migrar middleware a `proxy` cuando Next lo requiera definitivamente.
