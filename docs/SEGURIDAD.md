# Seguridad de Trimly

## Alcance

Este documento resume los controles de seguridad implementados en el código de carlos y los límites que todavía requieren verificación externa o decisión operativa. No sustituye una auditoría independiente.

## Controles implementados

### Aislamiento multi-tenant
- Las rutas administrativas validan sesión, rol y cuenta activa mediante src/lib/admin.ts (equireAdmin, equireOwner, ssertBarbershop).
- La lectura de barbería en rutas públicas se limita por slug y estado (publicAccess / consultas filtradas por arbershopId).
- Las lecturas de recursos privados (fotos técnicas, recibos, comprobantes) verifican pertenencia al local antes de responder.
- Las operaciones de disponibilidad/reserva bloquean el local y validan servicio/barbero/cliente dentro del mismo arbershopId.

### Autenticación y sesiones
- Credenciales con bcrypt y política de contraseñas (src/lib/password-policy.mjs).
- Cuota de intentos de inicio de sesión y soporte de segundo factor / acceso de dispositivo (src/lib/auth.ts).
- Revocación de sesión cuando cambia la contraseña o se desactiva la cuenta (callbacks JWT).
- Recuperación de cuenta con flujo controlado por servidor; no se exponen secretos ni enlaces permanentes.

### Autorización por rol
- src/proxy.ts restringe /admin, /barbero y /plataforma según rol.
- Excepciones deliberadas: /api/auth (flujo propio de NextAuth) y /api/mp/webhook (webhook externo con validación propia).
- Roles previstos: SUPER_ADMIN, OWNER, RECEPTION, BARBER.

### Validación y protección de entradas
- Esquemas Zod estrictos en endpoints públicos y administrativos; no se aceptan campos sensibles como arbershopId/ole desde el cliente en rutas protegidas.
- eadJson() limita tamaño del cuerpo leyendo el stream; equestError() valida origen/tamaño/tipo para rutas mutantes.
- SQL dinámico restringido a identificadores/consultas controladas en mantenimiento (src/server/maintenance.ts) con lista fija de tablas y comillas de identificador.

### Archivos e imágenes
- Fotos de diseño: data:image/webp;base64, validación de bytes reales (inspectPhoto), dimensiones/páginas y reescritura con sharp.
- Las fotos privadas de fichas técnicas se sirven solo tras validar propiedad del local.
- El almacenamiento de diseño admite adaptador local/S3 con registro de activos y limpieza diferida; las fotos privadas permanecen en PostgreSQL.

### Cabeceras y navegador
- 
ext.config.ts aplica cabeceras base: X-Content-Type-Options: nosniff, Referrer-Policy, CSP base y Permissions-Policy.
- localhost/127.0.0.1 se mantienen para desarrollo; la configuración de producción debe usar HTTPS y origen real.

### Secretos y datos
- .env.example y deploy/production.env.example documentan variables sin valores reales.
- .gitignore excluye .env, .local-saas, respaldos y artefactos locales.
- No se deben subir credenciales, respaldos ni datos reales de clientes al repositorio.

## Verificación realizada en esta rama

- 
pm test: 196 pruebas aprobadas (47 archivos).
- Auditoría estática del proyecto (
pm run audit:security) y pruebas de aislamiento fueron reportadas en docs/AUDITORIA-SEGURIDAD.md para la base previa; deben repetirse después de cambios relevantes.
- La verificación de aislamiento/backup/restore en PostgreSQL temporal está documentada en docs/INFORME-PRUEBAS.md y docs/FASE-29.md.

## Riesgos pendientes / bloqueos

- **Revisión independiente pendiente:** matriz completa de permisos por endpoint para SUPER_ADMIN/OWNER/RECEPTION/BARBER, pruebas de intrusión autorizadas y revisión externa de seguridad.
- **Dominios personalizados:** la validación real DNS/TLS y la prevención de apropiación de dominios dependen de proveedor y credenciales; no se activó integración externa real.
- **Dependencias:** revisar alertas de 
pm audit (especialmente árbol completo) y planificar migraciones mayores (
ext-auth/
odemailer) sin romper compatibilidad.
- **Rate limiting en borde:** complementar cuotas en aplicación con reglas de borde/WAF en el proveedor cuando exista despliegue real (ver docs/CLOUDFLARE-ESTABILIDAD.md).
- **Datos reales:** no usar bases con datos de clientes para pruebas destructivas; separar desarrollo, pruebas, demo y producción.

## Reglas operativas

- No exponer DATABASE_URL, tokens ni secretos en chat, logs o Git.
- No ejecutar db push/seed/reset sobre bases con datos reales.
- Validar cambios de seguridad con pruebas de regresión y revisión de código antes de desplegar.
- Cualquier integración externa (DNS, almacenamiento, correo, pagos, WhatsApp) debe activarse solo con autorización y sin costos no aprobados.
