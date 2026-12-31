# Fase 29 · avance para revisión

## Implementado en esta entrega

- La publicación incrementa `SiteEdition.publishedRevision` en la misma transacción que guarda el diseño publicado. Guardar o descartar borradores no incrementa esa revisión.
- La portada pública consulta la revisión cada 60 segundos mientras está visible. Si cambia, ofrece actualizar manualmente. Las rutas de reserva y compra no activan esta comprobación.
- El editor permite exportar e importar un diseño visual en JSON. La importación muestra una vista previa y requiere aplicarse al editor antes de guardar o publicar.
- El panel central de infraestructura muestra recuentos de barberías, publicaciones, almacenamiento de imágenes y fecha de última publicación registrada.
- Las imágenes locales del diseño se incorporan al archivo exportado. Los enlaces externos permanecen como enlaces. Las imágenes de catálogo se asocian por nombre cuando existe una coincidencia única.
- La portabilidad incluye catálogo y horarios. Crea el catálogo en un destino vacío y prepara el diseño para su revisión y publicación manual.
- El alta central admite un catálogo inicial. Tras crear los barberos, Portabilidad permite completar horarios y preparar el diseño conservando el catálogo existente.
- El panel de dominio muestra la dirección actual, la fecha registrada y el código QR.
- El panel de infraestructura muestra consumo por barbería, alertas de almacenamiento y actividad reciente de publicación.
- El propietario puede pausar la portada y las nuevas reservas en línea mediante mantenimiento. Las citas existentes permanecen disponibles.

## Estado pendiente

La conexión de dominios propios y subdominios automáticos, la validación con un proveedor externo real y la integración de los avances de Jeremy siguen pendientes. El adaptador S3 para imágenes de diseño está disponible y PostgreSQL sigue siendo el proveedor predeterminado. Las fotos privadas continúan en la base. Los barberos de destino se crean mediante el flujo habitual antes de completar los horarios.

La revisión específica de ciberseguridad y las pruebas de aislamiento solicitadas requieren una revisión independiente. No se han ejecutado en esta entrega.

No se modificó ningún servicio externo. La preparación para cinco barberías reales sigue sin verificarse.

## Cambio de base de datos

Aplicar `prisma/site-publication.sql`, `prisma/site-publication-date.sql`, `prisma/site-maintenance.sql` y `prisma/site-asset-storage.sql` en una base de ensayo antes de desplegar el código nuevo. La revisión inicial es 0, las fechas anteriores quedan sin registrar y el mantenimiento queda desactivado. Los SQL son idempotentes. Generar el cliente Prisma con el esquema actualizado durante la compilación.

Para producción, acordar una ventana, verificar el respaldo y obtener autorización del operador. No ejecutar `db push` sobre una base poblada.

## Verificación

- Prisma Client generado, TypeScript y ESLint aprobados.
- Compilación de producción con Webpack aprobada.
- 173 pruebas funcionales aprobadas. No se ejecutaron tres suites especializadas de seguridad.
- La transferencia de catálogo y horarios se verificó con PostgreSQL 16 temporal, incluyendo un destino sin coincidencia y un segundo intento de importación.
- En PostgreSQL 16 temporal se aplicó dos veces el SQL sobre el esquema anterior. La ruta pública devolvió la revisión esperada antes y después de actualizarla.
- El SQL de mantenimiento se aplicó dos veces en PostgreSQL 16 temporal. Se verificaron la pausa, la reactivación, la revisión y la actividad registrada.
- El SQL de almacenamiento se aplicó dos veces. Se verificaron un respaldo y una restauración completos en bases temporales. El ciclo del adaptador se probó con un almacén simulado.
- El alta con catálogo inicial y la continuación de horarios se verificaron en PostgreSQL temporal.
- Se capturaron 48 pantallas públicas con Chrome y datos ficticios, correspondientes a las seis plantillas en ocho anchos entre 320 y 1920 píxeles. Los tamaños reales coinciden con los solicitados.
- Se revisó la vista de mantenimiento en Chrome a 390 y 1440 píxeles. Durante la pausa, la navegación ofrece consultar citas o contactar con la barbería.
- El adaptador se probó por HTTP contra S3rver local. Se verificaron escritura, lectura, conversión al respaldo portátil y eliminación de objetos de prueba.
- Con PostgreSQL 16 temporal y S3rver se verificaron el registro de la carga, su confirmación, lectura, conversión portátil y limpieza mediante la cola.
- Se ejecutó un respaldo completo con una imagen S3 local y se restauró en una segunda base temporal. La imagen restaurada quedó en PostgreSQL con los mismos bytes.
- Se incorporaron mejoras visuales de Jeremy de forma selectiva y se verificó la combinación con 184 pruebas funcionales, TypeScript, ESLint y build. La integración completa sigue pendiente según `docs/INTEGRACION-JEREMY-CARLOS.md`.
- La revisión de las capturas mostró imágenes externas pendientes de carga en algunas vistas. Se revisaron en Chrome el editor, el panel central y el aviso de publicación. Al pulsar Actualizar página, el aviso desapareció tras cargar la revisión nueva.
