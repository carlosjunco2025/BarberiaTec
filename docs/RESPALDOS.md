# Respaldos y cambio de publicación

El proyecto dispone de `npm run backup` y `npm run restore`. El procedimiento operativo existente está en [DESPLIEGUE.md](./DESPLIEGUE.md).

La columna `publishedRevision` forma parte de `SiteEdition` y se incluye en los registros respaldados. Antes de desplegar, validar una restauración en una base temporal independiente y comprobar que la columna existe en el destino.

El respaldo incorpora las imágenes de diseño externas al archivo mediante su contenido base64. La restauración las guarda en PostgreSQL, aunque el origen usara S3. Si un objeto externo no está disponible, el respaldo falla y se reintenta. La cola temporal de limpieza no se restaura.

No restaurar encima de una base con datos activos. La aplicación del SQL en un entorno real requiere autorización del operador.
