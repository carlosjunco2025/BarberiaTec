# Encargo para Carlos y su asistente de desarrollo

Actúa como responsable técnico de la fase 26 de Trimly. Trabaja sobre el código existente, implementa y prueba los cambios que puedas. Tu objetivo es demostrar que una barbería piloto puede completar el recorrido desde una reserva en un teléfono hasta su cobro y cierre de caja, sin comprometer datos de otros locales. El presupuesto adicional es cero. Devuelve un Pull Request para revisión de los dos socios.

## Estado de partida

- Repositorio https://github.com/carlosjunco2025/BarberiaTec. La marca es Trimly. La fase 25 se integró mediante PR #8 en 0a6c0315edfca132a878427b66ec063d5ee74bfe. La fase 26 parte de esa integración en la rama feat/public-booking. Había 149 pruebas aprobadas. Confirma la situación actual.
- El último despliegue verificado en https://trimly-pilotos-pe.netlify.app/ es un simulador estático. Debe seguir accesible durante el desarrollo. El proyecto separado de Neon se llama trimly-pilotos-pe. Al prepararlo tenía 65 tablas, 3 planes y 0 usuarios. No presupongas que sigue vacío. No contiene una cuenta central utilizable por defecto.
- La aplicación completa aún no se ha verificado en internet. La configuración de la conexión de Neon en Netlify quedó bloqueada. Los intentos con secretos de alcance limitado fallaron y la aprobación automática rechazó exponer DATABASE_URL como variable ordinaria de alcance general. No intentes eludir esa restricción. No pidas claves por chat, no leas todas las variables ni subas datos locales.
- La rama de entrega es [feat/public-booking](https://github.com/carlosjunco2025/BarberiaTec/tree/feat/public-booking). Ya incluye la demo mejorada, las cabeceras de privacidad, netlify.toml y el modo TRIMLY_PREVIEW. Ignora los paquetes y parches anteriores. La rama master por sí sola solo contenía hasta la fase 25 en el momento de esta entrega.

## 1. Empieza desde GitHub

Actúa como responsable de desarrollo y despliegue de Trimly. Inspecciona y ejecuta las tareas con el código del repositorio. Lee AGENTS.md si existe, README.md, TRIMLY.md, FASE-24.md, OPERACION.md, package.json y prisma/schema.prisma. Conserva el trabajo de ambos socios.

Desde una carpeta de trabajo nueva puedes comenzar así:

    git clone --branch feat/public-booking https://github.com/carlosjunco2025/BarberiaTec.git Trimly-Carlos-26
    cd Trimly-Carlos-26
    git switch -c feat/carlos-trimly-26

Si ya tienes el repositorio, comprueba el remoto y el estado de tus archivos. En lugar de cambiar la rama de tu directorio actual, crea un directorio de trabajo aparte desde la rama de entrega:

    git status --short --branch
    git remote -v
    git fetch origin
    git worktree add -b feat/carlos-trimly-26 ../Trimly-Carlos-26 origin/feat/public-booking
    cd ../Trimly-Carlos-26

Elige una sola opción. Si la rama de Carlos ya existe, revisa y conserva sus commits antes de continuar. Usa otro nombre libre si hace falta. No fuerces cambios ni borres ramas. No subas nada a carlos, feat/public-booking ni master.

Antes de editar revisa las diferencias y registra el commit de partida:

    git log -1 --oneline
    git diff --stat origin/master...HEAD
    git status --short --branch
    npm ci
    npm run db:generate
    npm test

Prepara una base local independiente con datos ficticios. Revisa las variables de ejemplo sin copiar credenciales reales. Comprueba el modo de demostración con TRIMLY_PREVIEW=on y SAAS_SIGNUP=off en local. Asegúrate de que la página ofrece el simulador, la API no guarda contactos y el registro no se habilita. Valida por separado el funcionamiento normal en un entorno aislado. El simulador estático se prueba con public/demo/index.html, sin exigirle las rutas del SaaS.

## 2. Despliegue y protección de datos, prioridad máxima

- Reproduce la compilación limpia de Next.js, Prisma y PostgreSQL. Verifica la compatibilidad de Node, los binarios Prisma para Linux y las funciones de Netlify. Revisa las advertencias de empaquetado por lecturas dinámicas de respaldos en src/app/plataforma/lanzamiento/page.tsx. Comprueba que el artefacto excluye .env, .local-saas, respaldos, logs, archivos privados y datos de prueba.
- Comprueba si el plan gratuito permite inyectar secretos con alcance mínimo únicamente en el servidor. Si no, documenta una alternativa gratuita compatible con uso comercial y con límites de gasto efectivos. Espera aprobación de los socios antes de cambiar proveedor o publicar. No contrates planes, no actives facturación ni añadas tarjetas. No expongas la base de desarrollo con túneles.
- Usa una base desechable para pruebas. Verifica compatibilidad del esquema, límites de conexiones y migraciones no destructivas. Nada de reset, seed de demostración ni db push sobre la base compartida. Prepara respaldo, restauración de ensayo y reversión de la versión web.
- Verifica URL HTTPS, origen de autenticación, sesiones, segundo factor, cuotas y separación entre barberías. Prepara la creación segura de la primera cuenta central desde un entorno autorizado, sin claves predecibles ni públicas. Conserva el acceso anterior, las reglas de contraseña y la recuperación de cuenta. No crees cuentas reales por tu cuenta.
- Desactiva las altas públicas, los cobros reales y los envíos externos de mensajes y correos durante las pruebas. Revisa que TRIMLY_PREVIEW=on impida altas y captación de datos tanto desde formularios como desde la API. Comprueba qué pasa al faltar configuración. Verifica cómo funcionarían renovaciones, recordatorios y copias periódicas sin procesos permanentes. No habilites tareas que dupliquen cobros o avisos.

## 3. Pruebas y correcciones

- Ejecuta npm run db:generate, npm test, npm run lint, npm run build y node scripts/trimly-smoke.mjs con la URL del entorno completo de prueba. Ejecuta npm run preflight antes de proponer producción. Registra lo pendiente sin inventar RUC, dominio, datos del operador, credenciales ni aprobaciones legales. No pruebes las rutas privadas del SaaS sobre el simulador estático como si fuera la aplicación completa.
- En una base aislada crea cinco barberías ficticias. Comprueba dos altas simultáneas para la última plaza, rechazo de una sexta, archivo, seguimiento de 14 días, opiniones y separación de permisos de central, propietario, recepción y barbero. Verifica que solo el titular correcto pueda ver archivos privados.
- Recorre una reserva desde el teléfono, evita una reserva duplicada, confirma, atiende, añade un producto y registra el pago simulado. Reconcilia inventario, caja, comisiones e informes con cifras esperadas. Prueba cancelación y reprogramación. Verifica por separado el pago de suscripción, el rechazo de referencias duplicadas y la concesión única del beneficio de fundador y referido.
- Revisa las seis plantillas, enlaces, mapas, imágenes, carrito, agenda y PWA en 320, 390, 768 y 1440 px. Prioriza controles táctiles claros, contraste y rapidez. Mantén la marca Trimly y los radios moderados. Distingue emulación de pruebas físicas. Incluye pruebas de regresión para cada fallo corregido.

## 4. Entrega de la fase 26

Haz commits pequeños. Si tienes permiso del propietario del repositorio, sube solo tu rama y abre un PR hacia master. No lo fusiones ni sustituyas el sitio público sin revisión. Adjunta un resumen de cambios, capturas sin datos privados, pruebas ejecutadas y resultados, riesgos, bloqueos y pasos de reversión. Si master aún no incluye la fase 26, indica que el PR contiene también los cambios heredados de feat/public-booking. Separa los estados de demo pública, aplicación en pruebas y producción con datos reales. Si falta acceso, continúa las tareas independientes y pide únicamente el permiso concreto. Termina con una decisión justificada sobre si podemos incorporar a la primera barbería y qué falta para llegar a cinco.

## 5. Continuidad después de la fase 26

Trabaja por fases, con pruebas y entregas separadas. Si falta un acceso externo, avanza con lo que pueda verificarse localmente.

- Fase 27. Audita aislamiento entre locales, permisos, segundo factor, recuperación, límites de solicitudes, validación de imágenes y protección de comprobantes. Corrige fallos y añade pruebas de regresión.
- Fase 28. Mide consultas, tiempos de respuesta y memoria con 5, 50, 100 y 500 locales ficticios solo en un entorno propio aislado. Informa de resultados reales y de límites de capacidad.
- Fase 29. Revisa recordatorios, recuperaciones, vencimientos, renovaciones y alertas de inventario. Prueba reintentos y evita duplicados sin enviar mensajes ni ejecutar cobros externos.
- Fase 30. Repite el recorrido comercial de la sección 3 con cinco negocios ficticios y entrega un informe de preparación para el piloto. Separa fallos bloqueantes, mejoras opcionales y decisiones comerciales de los socios.
