## Trimly

Consulta [Primeras cinco barberías](TRIMLY.md) para operar el piloto y revisar el despliegue de la fase 25. La carpeta histórica del repositorio conserva su nombre.

Consulta también [PILOTO.md](PILOTO.md). Revisa [la propuesta de integración](INTEGRACION-CARLOS.md) y [la activación](ACTIVACION.md). Las instrucciones antiguas de Don Filo solo describen el entorno demo. No ejecutes seed en una base con datos de clientes.

Lee [SAAS.md](SAAS.md) para iniciar la plataforma, configurar el administrador central y operar las renovaciones. Este documento tiene prioridad sobre las instrucciones anteriores de demostración.

## Actualización del panel

Consulta [Operación y despliegue](OPERACION.md) antes de configurar producción o restaurar datos. Las cuentas y valores de demostración son solo para pruebas.

# Barber SaaS (Don Filo demo)

Sistema web SaaS para barberías (multi-tenant) construido con Next.js 16 (App Router) + TypeScript.

## Stack

- Next.js 16 (App Router), TypeScript
- Tailwind CSS 4 (tema público carbón/dorado/crema)
- Prisma ORM + PostgreSQL
- Auth.js (NextAuth v5, Credentials) con roles
- Framer Motion, Embla Carousel, Lucide, Sonner
- Zod, date-fns, TanStack Query, Recharts/FullCalendar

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

## Experiencia pública

Las rutas `/{slug}` incluyen una portada responsive, carta de servicios, equipo, productos, contacto, reserva y consulta de citas. La identidad pública lee el color, logo y datos de contacto de cada barbería; los horarios se derivan de los horarios publicados para sus barberos activos.

- Imágenes de catálogo e inspiración: `src/lib/images.ts`. Se pueden reemplazar las URL de Unsplash; las imágenes de tenant se cargan sin optimización y muestran un fallback si no están disponibles.
- La reserva utiliza únicamente los endpoints existentes `/api/public/{slug}/services`, `/barbers`, `/availability` y `/appointments`. La reserva “cualquiera disponible” consulta los horarios de cada barbero y confirma con el barbero real que corresponde al slot.
- El carrito de productos se guarda localmente por barbería. El pedido se coordina por WhatsApp o teléfono para recojo en tienda; no se crea una orden ni se realiza un cobro online.
- El formulario de contacto prepara un mensaje en WhatsApp, ya que el proyecto no cuenta con un endpoint público de contacto.
- Las imágenes externas de Unsplash están autorizadas en `next.config.ts`; las fuentes Playfair Display e Inter se cargan desde `next/font/google`.

El diseño y sus tokens están limitados a `src/app/[slug]` y a los componentes compartidos en `src/components/public`; no alteran las pantallas de administración, autenticación ni la lógica de disponibilidad.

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
