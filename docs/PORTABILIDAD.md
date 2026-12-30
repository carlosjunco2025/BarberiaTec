# Portabilidad de barberías

## Exportar

1. En el panel de propietario, abrir **Ajustes → Portabilidad**.
2. Descargar la configuración. Contiene el diseño publicado, los servicios, productos y horarios.
3. Las imágenes locales del diseño se incorporan al JSON. Las imágenes externas conservan su URL y dependen de que siga disponible.
4. Revisar los avisos del archivo. Una foto base local de catálogo se incorpora al diseño cuando no existe una foto personalizada para ese elemento. Si hay una personalizada, la foto base puede requerir reasignación manual.

El archivo no incluye cuentas, contraseñas, clientes, reservas, movimientos financieros ni existencias. El inventario inicial de los productos importados es cero.

## Importar en otra instalación

1. Crear la barbería y sus barberos mediante el flujo habitual. Usar nombres visibles únicos que coincidan con los del origen.
2. Entrar como propietario en el destino y abrir **Portabilidad**. El destino debe tener el catálogo vacío y los barberos coincidentes sin horarios.
3. Seleccionar el JSON y revisar los servicios, precios, productos, horarios y avisos de la vista previa.
4. Confirmar **Crear catálogo y horarios**. La operación crea servicios, productos y turnos en una transacción. Los nombres duplicados, horarios superpuestos y coincidencias ambiguas requieren corrección antes de importar.
5. Descargar el diseño preparado. Abrir **Diseño web**, importar ese archivo, revisar el borrador y publicar cuando corresponda.
6. Revisar precios, disponibilidad, fotografías y existencias en destino.

La importación usa los identificadores nuevos del catálogo para preparar el diseño. No crea cuentas de barberos ni publica automáticamente. Si la conexión se interrumpe durante la creación, revisar el catálogo antes de repetir. El diseño y su publicación se guardan por separado.

## Transferencia solo visual

En **Diseño web → Transferir diseño visual** también se puede exportar un diseño sin crear el catálogo. Al importarlo se asocian fotos por nombre cuando hay una coincidencia única. El guardado del diseño admite hasta 8 MiB por solicitud. Reducir imágenes si se supera ese límite.

Compartir los archivos únicamente con las personas que deban recibir la configuración comercial.
