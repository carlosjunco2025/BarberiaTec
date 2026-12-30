# Portabilidad de barberías

## Exportar

1. En el panel de propietario, abrir **Ajustes → Portabilidad**.
2. Descargar la configuración. Contiene el diseño publicado, los servicios, productos y horarios.
3. Las imágenes locales del diseño se incorporan al JSON. Las imágenes externas conservan su URL y dependen de que siga disponible.
4. Revisar los avisos del archivo. Una foto base local de catálogo se incorpora al diseño cuando no existe una foto personalizada para ese elemento. Si hay una personalizada, la foto base puede requerir reasignación manual.

El archivo no incluye cuentas, contraseñas, clientes, reservas, movimientos financieros ni existencias. El inventario inicial de los productos importados es cero.

## Importar en otra instalación

### Crear la barbería desde el panel central

1. En el alta central, seleccionar el archivo de portabilidad en **Configuración inicial opcional**.
2. Revisar el recuento y completar el alta habitual. Se crean servicios y productos junto con la barbería. El inventario inicial es cero.
3. Conservar el archivo original. Una vez creados los barberos de destino, continuar con **Completar catálogo existente** desde Portabilidad.

### Destino ya preparado

1. Crear la barbería y sus barberos mediante el flujo habitual. Usar nombres visibles únicos que coincidan con los del origen.
2. Entrar como propietario en el destino y abrir **Portabilidad**. Para crear el catálogo, debe estar vacío. Para completarlo, los nombres de servicios y productos deben coincidir de forma única.
3. Seleccionar el JSON y revisar los servicios, precios, productos, horarios y avisos de la vista previa.
4. Confirmar **Crear catálogo y horarios** o **Completar catálogo existente**. La segunda opción conserva los precios y demás datos actuales y añade únicamente horarios. Los barberos coincidentes deben estar sin horarios. Los nombres duplicados, horarios superpuestos y coincidencias ambiguas requieren corrección.
5. Descargar el diseño preparado. Abrir **Diseño web**, importar ese archivo, revisar el borrador y publicar cuando corresponda.
6. Revisar precios, disponibilidad, fotografías y existencias en destino.

La importación usa los identificadores nuevos del catálogo para preparar el diseño. No crea cuentas de barberos ni publica automáticamente. Si la conexión se interrumpe durante la creación, revisar el catálogo antes de repetir. El diseño y su publicación se guardan por separado.

## Transferencia solo visual

En **Diseño web → Transferir diseño visual** también se puede exportar un diseño sin crear el catálogo. Al importarlo se asocian fotos por nombre cuando hay una coincidencia única. El guardado del diseño admite hasta 8 MiB por solicitud. Reducir imágenes si se supera ese límite.

Compartir los archivos únicamente con las personas que deban recibir la configuración comercial.
