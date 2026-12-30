# Infraestructura de publicación

La aplicación Next.js sirve las barberías mediante rutas `/{slug}`. El contenido publicado se guarda en PostgreSQL y la aplicación puede publicar cambios sin reconstruirse. La revalidación existente se ejecuta al guardar el diseño.

La nueva revisión pública permite avisar a quien permanezca en la portada. El usuario decide cuándo actualizar. La agenda, las reservas y el carrito mantienen sus propios flujos.

El panel `/plataforma/infraestructura` muestra métricas obtenidas de PostgreSQL. La fecha de publicación se registra a partir de esta versión.

## Componentes y estado

| Componente | Estado |
| --- | --- |
| Aplicación Next.js | Existe en el repositorio |
| PostgreSQL y Prisma | Existen. La columna nueva requiere aplicar el SQL |
| Imágenes de diseño | Persisten en PostgreSQL mediante `SiteAsset` |
| Almacenamiento externo | Pendiente de integrar y validar |
| Dominios personalizados | Pendientes |
| Publicación en internet | Depende del entorno y de las decisiones de los operadores |

La documentación de [Next.js en Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) describe el adaptador y la revalidación. No se comprobó la configuración de una cuenta real.
