# Infraestructura de publicación

La aplicación Next.js sirve las barberías mediante rutas `/{slug}`. El contenido publicado se guarda en PostgreSQL y la aplicación puede publicar cambios sin reconstruirse. La revalidación existente se ejecuta al guardar el diseño.

La nueva revisión pública permite avisar a quien permanezca en la portada. El usuario decide cuándo actualizar. La agenda, las reservas y el carrito mantienen sus propios flujos.

El panel `/plataforma/infraestructura` muestra métricas obtenidas de PostgreSQL. La fecha de publicación se registra a partir de esta versión.

El panel lista barberías por páginas, publicación registrada, revisión y consumo de imágenes por barbería. Avisa al llegar al 80 % del límite de 64 MiB del editor. Las cifras usan el tamaño equivalente en base64 de las imágenes de diseño, tanto locales como externas.

La actividad muestra las últimas 20 publicaciones y los conflictos o fallos de la transacción de publicación registrados desde esta versión. Si la base de datos no responde, puede faltar el registro del fallo. Las solicitudes rechazadas antes de guardar no generan actividad.

También registra la activación y desactivación del mantenimiento. El cambio incrementa la revisión pública y se coordina con las nuevas reservas en línea.

## Componentes y estado

| Componente | Estado |
| --- | --- |
| Aplicación Next.js | Existe en el repositorio |
| PostgreSQL y Prisma | Existen. La columna nueva requiere aplicar el SQL |
| Imágenes de diseño | PostgreSQL por defecto, con adaptador S3 opcional |
| Almacenamiento externo | Adaptador disponible, pendiente de validar con el proveedor elegido |
| Dominios personalizados | Pendientes |
| Publicación en internet | Depende del entorno y de las decisiones de los operadores |

La documentación de [Next.js en Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) describe el adaptador y la revalidación. No se comprobó la configuración de una cuenta real.
