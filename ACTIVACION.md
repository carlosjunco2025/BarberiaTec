# Alta y primeras reservas

1. Desde la portada, elige un plan publicado. La prueba dura 14 días. El formulario propone una dirección editable y muestra el enlace de reservas. Si ya tienes sesión, utiliza otra ventana privada para comprobar el registro público.
2. Inicia sesión con la cuenta creada. El panel abre **Activación y QR**. Cada paso confirmado se guarda en PostgreSQL. Los borradores del asistente se recuperan al recargar la misma pestaña. No se guarda la contraseña. Cierra la pestaña al terminar si compartes el equipo.
3. Elige un color, dirección y WhatsApp. Si todavía no hay una edición guardada, puedes elegir una plantilla incluida en el plan. Estos datos se publican en la web del local. En Diseño web puedes cambiar el logo, las fotos y la portada.
4. Publica el primer servicio con precio y duración. Configura los días y el turno. Si aún no hay un barbero activo, necesitarás un correo diferente y una contraseña para su cuenta. Usa Barberos y Horarios para modificar la comisión inicial del 40 %, descansos o turnos adicionales.
5. Antes de mostrar el QR se busca el primer turno disponible para el servicio más corto de los próximos siete días, en hora de Lima. Si no hay turnos, revisa horarios y bloqueos. Comprueba la agenda desde el enlace de reservas. La comprobación de configuración no garantiza un turno libre para una fecha concreta. Descarga el QR en SVG. Si la URL apunta a localhost o 127.0.0.1, solo sirve en el equipo local. Para distribuir el QR configura la URL pública de la instalación y vuelve a descargarlo.

## Invitaciones

Comparte el enlace de **Activación y QR**. Se atribuyen solo nuevas altas públicas con una invitación válida y vigente. El invitado puede retirar la atribución antes de registrarse. El propietario ve totales de altas y primeros pagos, sin datos de contacto del invitado. No se aplican premios monetarios ni descuentos.

## Crecimiento

En la central, Crecimiento mide la configuración actual, las citas online no canceladas y las conversiones con al menos una orden de suscripción pagada. Las operaciones del laboratorio no se incluyen. El porcentaje de activaciones en 5 y 15 minutos toma las altas web y referidas que completaron el asistente, no las altas manuales. La retención corresponde al acceso activo de quienes pagaron alguna vez y el abandono tras pago a su vencimiento actual. No son tasas mensuales de bajas. La alerta de revisión cubre suspensión, baja programada o vencimiento en las próximas 72 horas.

## Actualización

El modo local de Windows verifica el respaldo y aplica la actualización al iniciar. Para actualizar instalaciones externas desde la fase 8, guarda y verifica un respaldo, pausa la aplicación y los procesos programados, aplica una vez prisma/growth.sql y regenera Prisma antes de compilar. Los respaldos anteriores se restauran sin inventar invitaciones ni fechas de apertura. El alta pública conserva los controles de verificación de correo y registro existentes.

## Prueba comercial de la fase 22

- En la portada pulsa **Simular reserva**. Elige hora como cliente, marca la cita atendida como barbero, añade la cera en caja y cobra. Verifica ventas de S/ 235, comisión acumulada de S/ 88, siete ceras y nueve visitas. Reiniciar o 15 minutos de inactividad borran ese estado. Las acciones son ficticias.
- En **Activación y QR** importa una hoja con encabezados nombre y whatsapp. CSV en UTF-8 separado por coma o punto y coma, o XLSX simple con sheet1.xml. Máximo 500 clientes y 500 KB. Usa valores sin fórmulas y revisa la vista previa. Se omiten teléfonos duplicados en el local, también celulares peruanos con y sin +51. Las campañas requieren permiso aparte.
- En **Ayuda y soporte** el propietario revisa las guías, adjunta una captura opcional y consulta la respuesta. En **Crecimiento** el administrador central responde y cierra el caso. Las consultas comerciales requieren contacto manual externo. Las notas de ventas quedan en la central.
- Los indicadores de visitas, uso de la demo y errores del navegador cuentan pestañas por día de Lima durante 30 días. Son orientativos. El ingreso mensual estimado suma las cuotas vigentes con primer pago verificado. La alerta de inactividad usa la fecha de creación de la última cita no cancelada, o el alta del local si nunca recibió citas.

## Antes de publicar

1. En instalaciones de fase 21 pausa operaciones, verifica una copia cifrada, regenera Prisma y aplica prisma/launch.sql antes de arrancar la versión nueva. El iniciador local de Windows automatiza esta actualización. Verifica /api/health y restaura la copia de prueba en un esquema vacío separado.
2. Configura la dirección pública HTTPS, el contacto comercial, las claves de producción y el segundo factor central. Revisa la política de privacidad y la conservación de capturas y contactos. Prueba acceso y recuperación de cuenta desde otra red.
3. Comprueba en teléfonos físicos la reserva desde QR, el formulario de ayuda y los permisos de otro local. Prueba la carga en el alojamiento definitivo. Asigna una persona a la bandeja y programa controles de salud y recuperación de copias.
4. Mantén pagos y correos de prueba separados del entorno comercial hasta validar las credenciales y los costos del proveedor. Las métricas locales no predicen el rendimiento del alojamiento público.
