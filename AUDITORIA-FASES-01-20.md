# BarberiaTec · Auditoría previa a integración

Base revisada en feat/public-booking, commit e993d67, con las correcciones locales descritas aquí. Revisión funcional y de compatibilidad, en instalaciones locales y con importes simulados.

## Dictamen

Se puede preparar una revisión de integración tras incluir las correcciones locales. El lanzamiento comercial sigue pendiente. Al inicio y al final de la comprobación GitHub mostraba carlos en 46e2461, master en 4e93be7 y feat/public-booking en e993d67. La rama de trabajo incluye el historial de ambas ramas, con 32 y 26 commits adicionales respectivamente. No hay commits exclusivos de Carlos pendientes de incorporar. Esto no comprueba trabajos que estén en su ordenador ni garantiza que todas sus decisiones de diseño sigan presentes.

## Resultados por fase

| Fase | Área | Evidencia local |
|---|---|---|
| 1 | Web pública | Navegación y carga de catálogo, contacto y acceso al carrito revisados. Corregida la unión de turnos y descansos. |
| 2 | Reserva | Reserva rápida, cambio de fecha y disponibilidad en Edge. Día y horas de Perú independientes de la zona del proceso. |
| 3 | Diseño y avisos | Publicación con historial y avisos de stock y descansos en barberías temporales. |
| 4 | Automatización | Política automática y recordatorios guardados. Pruebas de reglas de avisos sin enviar mensajes. |
| 5 | Barbero | Agenda, deslizamiento, ingresos, estadísticas, objetivos, avisos y permisos. |
| 6 | Fidelización | Guardado de tasa y pruebas de cálculo de puntos, descuentos y promociones. |
| 7 | Suscripción SaaS | Dos ciclos del proceso de renovación sobre una suscripción a punto de vencer. Una orden pagada, un débito y una ampliación. |
| 8 | Proveedores | Simuladores local, Culqi y TAYPI con aprobación ficticia. La caja de ventas no cambió. |
| 9 | Activación | Asistente de configuración inicial, primer servicio y reglas de conversión. Sin validar entrega de correos. |
| 10 | Piloto | Precios, acceso por enlace QR y reglas de lanzamiento. No se probó la instalación de la PWA en un móvil real. |
| 11 | Plantillas | Publicadas Obsidian, Urban, Nordic, Heritage, Neon y Executive, revisadas a 320, 390 y 1440 px. Historial limitado a cinco diseños. |
| 12 | Caja y comisiones | Cobro mixto, comisión, cierre y bloqueo de movimientos tras el cierre. El mismo día comercial se usa en caja y agenda. |
| 13 | Reserva rápida | Selección de profesional, hora, reprogramación y pruebas de enlaces de reserva. |
| 14 | Adelantos | Simulación de abono, vencimiento, saldo y devolución. |
| 15 | Recuperación | Seguimiento, lista de espera y retirada del permiso de contacto. |
| 16 | Membresías | Venta, tarjeta privada, renovación y canje simultáneo del último cupo. |
| 17 | Fichas | Pruebas de acceso de barberos, consentimiento, alta y eliminación de fotos privadas. |
| 18 | Turnos | QR, capacidad, avisos y dos cierres simultáneos del mismo turno. |
| 19 | Insumos | Consumo, alertas, faltantes, reposición y control de versión. |
| 20 | Asistentes | Ocho temas administrativos, permisos, consulta pública de precios y cupos, elección de servicio y reserva. Se acotaron los cupos al calendario de 14 días. |

## Comprobaciones transversales

- 125 pruebas en 25 archivos, tanto con TZ=UTC como con TZ=America/Lima. TypeScript, compilación de producción y ESLint sobre src, tests y scripts sin errores. Comprobación de espacios en el diff superada.
- Copia separada del código con npm ci --offline --ignore-scripts --no-audit --no-fund y generación explícita de Prisma. Compilación sin conexión a la base comercial. npm avisó de compatibilidad de complementos de ESLint y dependencias transitivas obsoletas, entre ellas glob e inflight. Se conserva el archivo de versiones. No se ejecutó una consulta externa de vulnerabilidades.
- Seis recorridos locales de Edge repetidos tras los cambios y un recorrido adicional por 21 vistas de administración, simuladores, editor y cierre de caja. Se verificó la carga de las vistas y se ejercitaron los flujos indicados, no cada combinación de controles.
- Cierre con cuatro ingresos alrededor de dos medianoches de Lima. Solo entraron S/ 12 y S/ 23, sumando S/ 35 con diferencia cero. Se rechazó un ingreso posterior al cierre.
- Prisma validó el esquema local sin diferencias. Se restauró un respaldo cifrado en un esquema vacío y el restaurador comprobó los recuentos de las 49 tablas incluidas. El respaldo excluye cuotas temporales y accesos efímeros de repetición de reserva. No se hizo comparación binaria fila por fila.
- Ensayo desde el esquema de master con una barbería ficticia, inicialización SaaS y aplicación ordenada de los SQL hasta operations.sql. La barbería se conservó y la comparación final con Prisma no mostró diferencias. Se eliminaron los esquemas temporales y quedaron cero barberías de prueba con el prefijo de auditoría.
- Se corrigió también el arranque local cuando falta el esquema generado del cliente Prisma. La instalación de Windows fija TZ=America/Lima. Para otros entornos mantener esa zona, incluidos informes y procesos programados.

## Antes de publicar

 control de producción ejecutado con configuración local sobre una restauración aislada detectó pendientes. Comprobar en el entorno de destino los orígenes HTTPS coincidentes, identidad y RUC del operador, dirección, contacto, retención, enlace de reclamaciones y revisión de condiciones. Configurar segundo factor central, instrucciones de pago y SMTP si se habilitan altas públicas. Mantener cerradas las altas hasta poElder entregar los correos. Desactivar los modos de demostración al publicar.

No se usaron pasarelas bancarias reales, credenciales de proveedor, mensajes externos ni dispositivos físicos. Los recorridos temporales de Edge se ejecutaron desde el laboratorio local excluido de Git. Las pruebas de regresión de horarios y calendario están en tests. Antes de una futura fusión, volver a comparar las referencias remotas y revisar con Carlos los cambios visuales y el contrato de reservas. No se efectuó push, fusión ni despliegue.
