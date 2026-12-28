# Fase 23 · Piloto comercial

## Una demostración con un negocio

1. Desde la cuenta central, entra en **Ventas** y crea un contacto autorizado. Registra la cuota estimada en soles y la fecha del próximo contacto. Las fechas pendientes incluyen el día actual en Lima.
2. Arrastra una tarjeta o ábrela y elige su etapa. Para descartar indica el motivo. El potencial mensual suma las propuestas abiertas, sin ponderarlas por probabilidad. Las etapas comerciales son manuales salvo la generación de la demo y el alta desde ella.
3. En la ficha elige **Crear demo personalizada**. Carga un logo JPG, PNG o WebP autorizado, selecciona una plantilla y ajusta el color, el tamaño del equipo y los servicios. Reemplazar el enlace invalida el anterior. En producción comparte el QR solo con el propietario. Un enlace local de 127.0.0.1 solo funciona en ese equipo.
4. El enlace es válido por siete días o hasta el primer registro correcto. La información de la propuesta es visible para cualquiera que lo tenga. Las citas de ejemplo y los datos privados de ventas no se transfieren. El alta conserva logo, color, plantilla y servicios, clasificados inicialmente como cortes. El propietario crea las cuentas y horarios reales. El tamaño del equipo filtra los planes compatibles.
5. La sección **Pruebas** muestra avisos al abrir el tablero. Marca inactividad desde cinco días sin acceso del propietario, vencimiento a tres días o menos y posible renovación a partir de tres atenciones recientes en un local activo. La regla cuenta las atenciones completadas y comprueba la actividad reciente del propietario. Antes de abrir WhatsApp, comprueba el destinatario, su autorización y el texto. El envío es manual.
6. En **Informe de valor** el propietario puede descargar el PDF de prueba o de los últimos treinta días en planes de pago. La relación entre ingresos y cuota usa ingresos brutos de caja. No mide beneficios. Las ventas sueltas se contabilizan con el formato de venta directa del sistema.

## Acceso y recuperación

En **Cuenta** o **Mi cuenta**, introduce la contraseña actual, escanea el QR en una aplicación compatible con TOTP y confirma el código. Guarda los ocho códigos de recuperación fuera del sistema. Solo se muestran al crearlos. Cada código sirve una vez. Tras activar el segundo factor, espera al siguiente código del autenticador para volver a entrar. Renovar los códigos invalida los anteriores. La cuenta central con segundo factor individual no puede desactivarlo desde el panel.

La lista de sesiones distingue navegadores y sistemas por su descripción declarada. Cerrar una sesión impide la siguiente petición autenticada. Las antiguas sesiones anteriores a esta actualización requieren entrar de nuevo. El historial muestra los últimos 15 eventos y hay alertas por intentos fallidos y uso de códigos de recuperación. Los accesos centrales sin configuración individual conservan la verificación global existente fuera del entorno local.

## Instalación y revisión

En una instalación existente de fase 22, conserva por separado una copia cifrada y las claves de respaldo y autenticación. El iniciador local actualiza Prisma y aplica prisma/pilot.sql con respaldo. En otros entornos pausa los procesos, genera el cliente, aplica el SQL una sola vez y compila antes de reiniciar. Para una base vacía utiliza el esquema completo del proyecto. No cambies la clave NEXTAUTH_SECRET sin planificar la migración de los factores cifrados. La recuperación de una copia revoca las sesiones restauradas.

**Lanzamiento** consulta /api/health cada treinta segundos mientras la página permanece abierta. Muestra archivos de copia disponibles en BACKUP_DIR y la última restauración comprobada que conserve su archivo original. Las integraciones son indicadores de configuración. No envía correos ni realiza pagos de prueba. Antes de recibir clientes externos verifica HTTPS, el dominio, las copias fuera del equipo, los accesos y el correo real. Prueba el QR con otra red. El piloto puede registrar cobros manuales.
