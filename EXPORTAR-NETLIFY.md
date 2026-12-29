# Propuestas de Trimly para Netlify

## Preparar una propuesta

1. Entra como propietario de la barbería y abre **Diseño web**. Revisa en Catálogo que haya al menos un servicio visible. Configura los productos con stock, equipo y horarios desde sus secciones.
2. Elige plantilla, colores, fotos y textos. Guarda un borrador si quieres retomar el trabajo. La exportación también admite cambios pendientes sin modificar el borrador ni lo publicado.
3. Pulsa **Exportar para Netlify**. Revisa los conteos. Los testimonios redactados en el editor requieren selección expresa. Usa únicamente fotos, nombres y datos que puedas compartir.
4. Descarga y descomprime el ZIP. Abre index.html y revisa la propuesta en el navegador. Prueba la galería, la carta y el simulador.
5. Si decides publicar, arrastra la carpeta con index.html en la raíz a un sitio nuevo en Netlify Drop. Para actualizar el mismo enlace, vuelve a exportar y reemplaza el despliegue desde Deploys del sitio de esa barbería. Comprueba el dominio antes de subir la carpeta y revisa el saldo de tu plan.

## Alcance

El ZIP contiene una web estática. La navegación se adapta a una propuesta. Incluye precios y horarios de referencia, no consulta disponibilidad y no genera citas, compras ni cuentas. Para dar de alta al titular utiliza el Estudio de demos en Ventas. No hay sincronización automática con el ZIP.

Las imágenes subidas se copian con nombres nuevos hasta 32 MB en total. Fotos HTTPS, mapas y video pueden depender de servicios externos. Revisa que las URL sean públicas. El texto que escribas en los campos exportados quedará visible. La exportación excluye las fichas de clientes, cuentas, teléfonos del negocio, enlaces sociales, reseñas de clientes, cifras de actividad y biblioteca sin usar.

Una vez publicada, la copia no tiene vencimiento ni contraseña. Las instrucciones de no indexar no impiden que se comparta la URL. Retira el sitio cuando corresponda. No subas la carpeta del repositorio, archivos de configuración ni copias de la base.

## Desarrollo

El comando npm run saas:local y los pasos previos de npm run dev y npm run build ejecutan scripts/showcase/build.mjs. Para regenerar los archivos de public/trimly-export tras editar la portada, ejecuta node scripts/showcase/build.mjs y reinicia el servidor. Los archivos generados quedan fuera de Git.
