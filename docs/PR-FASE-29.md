# Borrador de PR · publicación e infraestructura

## Cambios

- Revisión de publicación para avisar a visitantes de la portada cuando hay una versión nueva.
- Transferencia de diseños visuales mediante JSON con vista previa y asociación de imágenes de catálogo por nombre.
- Transferencia de servicios, productos y horarios a un destino preparado, con diseño remapeado para publicar manualmente.
- Alta central con catálogo inicial y continuación de horarios y diseño desde Portabilidad.
- Página administrativa con enlace público y QR.
- Mantenimiento de la página y pausa de nuevas reservas en línea, con actividad y almacenamiento por barbería.
- Adaptador opcional S3 para imágenes de diseño, con cola de limpieza y respaldo portátil.
- Aviso de conflicto al guardar desde otra ventana, con opción de exportar los cambios locales.
- Panel central de infraestructura con métricas reales de PostgreSQL y fecha de nuevas publicaciones.
- Documentación de alcance, costos estimados e integración con Jeremy.

## Verificación realizada

- Prisma Client, TypeScript y ESLint completados.
- Build de producción con Webpack completado.
- 173 pruebas funcionales aprobadas. Tres suites especializadas de seguridad quedaron fuera de esta ejecución.
- La transferencia se comprobó en PostgreSQL 16 temporal con datos ficticios.
- Los parches SQL se aplicaron dos veces en PostgreSQL 16 temporal. Se comprobaron la revisión pública, la fecha, las métricas y el modo mantenimiento.
- Se restauró un respaldo completo en una segunda base temporal. El ciclo del adaptador de objetos se comprobó con un almacén simulado.
- Se verificó el catálogo inicial y la continuación de horarios en PostgreSQL temporal.
- Chrome generó 48 capturas públicas de seis plantillas en ocho anchos. Se revisaron resúmenes de escritorio y móvil. Algunas imágenes externas aparecieron pendientes de carga.
- Se revisaron el editor, la infraestructura y el aviso en Chrome. La actualización manual retiró el aviso al recibir la nueva revisión.

## Antes de desplegar

Aplicar los cuatro SQL documentados en `docs/FASE-29.md` primero en un entorno de ensayo. Verificar un respaldo y obtener autorización del operador antes de cualquier cambio en producción.

## Alcance pendiente

La conexión real de dominios y subdominios y la validación del proveedor externo de imágenes siguen pendientes. Los barberos se crean mediante el flujo habitual y el diseño se publica tras revisarlo. Las fotos privadas permanecen en PostgreSQL. La revisión específica de seguridad y aislamiento requiere una evaluación independiente.

## Integración

Comparar los cambios con `feat/public-booking` antes de fusionar. Consultar `docs/INTEGRACION-JEREMY-CARLOS.md` para los archivos compartidos. No se ha realizado la fusión.

Las mejoras visuales de `b75b65c` se incorporaron de forma selectiva. La integración completa conserva un conflicto pendiente en `src/app/api/public/launch/route.ts`. La combinación parcial pasó instalación limpia, tipos, lint, build y 184 pruebas funcionales.

La simulación con `b75b65c` encontró un conflicto de contenido en `src/app/api/public/launch/route.ts`. Queda pendiente acordar su resolución y verificar la combinación.
