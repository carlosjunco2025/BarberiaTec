# Almacenamiento de imágenes de diseño

## Estado y alcance

Las imágenes existentes permanecen en PostgreSQL. El proveedor predeterminado sigue siendo `database`. El adaptador opcional `s3` permite guardar nuevas imágenes de diseño en un servicio compatible con S3. Las fotografías privadas de fichas técnicas continúan en la base de datos y no se migran con esta opción.

## Preparación

1. Aplicar `prisma/site-asset-storage.sql` en una base de ensayo junto con los demás parches de la fase 29.
2. Generar Prisma y compilar la aplicación.
3. Para una instalación que ya disponga de almacenamiento compatible, el operador puede seleccionar `SITE_ASSET_PROVIDER=s3` y proporcionar `SITE_ASSET_S3_BUCKET`, `SITE_ASSET_S3_REGION` y, cuando corresponda, `SITE_ASSET_S3_ENDPOINT` en el entorno de ejecución. La identidad de acceso la proporciona el entorno del operador al SDK.
4. Comprobar carga, lectura, publicación y restauración en un entorno aislado antes de habilitarlo en producción. No se creó ningún recurso externo en esta entrega.

El adaptador usa direccionamiento por ruta. [Neon documenta la compatibilidad de operaciones S3](https://neon.com/docs/storage/s3-compatibility). Se necesita verificar la cuenta, disponibilidad y límites concretos del proveedor.

## Conservación y limpieza

Las fotos existentes conservan su ubicación. Cambiar el proveedor predeterminado afecta únicamente a las nuevas cargas. No cambiar el almacén de destino mientras haya referencias a él sin preparar una migración.

Las cargas externas se registran antes de enviarse. Las imágenes que dejan de estar referenciadas se incorporan a una cola. Ejecutar periódicamente `npm run assets:cleanup` desde un proceso del operador para procesarla. Los fallos se reintentan con espera creciente. La limpieza comprueba que no haya referencias activas antes de eliminar un objeto.

Los respaldos incorporan el contenido de las imágenes externas. La restauración recupera las fotos en PostgreSQL. El consumo del panel se expresa como tamaño equivalente en base64 para mantener el límite del editor entre proveedores.

## Prueba local con un servicio compatible con S3

La prueba de integración usa el adaptador y el SDK contra un servicio HTTP local. Crea dos objetos con nombres aleatorios, comprueba su lectura y su conversión al formato de respaldo, y elimina los objetos al terminar. Solo admite direcciones de bucle local.

1. Iniciar un servicio S3 compatible local y crear un bucket de prueba vacío.
2. Definir `SITE_ASSET_S3_ENDPOINT`, `SITE_ASSET_S3_BUCKET` y `SITE_ASSET_S3_REGION` únicamente en la sesión de la terminal. Proporcionar al SDK las credenciales del servicio temporal mediante su entorno habitual.
3. Ejecutar `npm run test:assets:s3`.
4. Detener el servicio temporal y retirar sus variables de la sesión.

Se verificó este recorrido con S3rver 3.7.1 local. También se comprobó con PostgreSQL 16 temporal el registro, la confirmación y la limpieza mediante la cola. La disponibilidad, cuotas y comportamiento de un proveedor en la nube todavía requieren una prueba en la cuenta del operador.

## Restauración con imágenes externas

`npm run test:assets:backup` comprueba el respaldo y la restauración completos con un objeto S3 local. Requiere dos bases PostgreSQL desechables y vacías llamadas `trimly_check` y `trimly_restore`, configuradas en `DATABASE_URL` y `RESTORE_DATABASE_URL`. También requiere las variables del servicio S3 local indicadas arriba y `TRIMLY_PREVIEW_DB=on` en la sesión.

La prueba crea registros en las bases y deja esos registros para desechar las bases al terminar. Usa únicamente entornos temporales. El objeto de prueba se elimina al finalizar. Se genera una clave temporal y se elimina la carpeta de respaldo de la prueba.
