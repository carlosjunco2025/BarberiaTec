# Caché de archivos estáticos de Trimly

Cloudflare ofrece Cache Rules en el plan gratuito. Para que funcionen, el registro DNS del sitio debe estar configurado como proxied en Cloudflare. Los archivos estáticos habituales ya son elegibles para caché por defecto.

## Archivos generados por Next.js

En **Rules → Cache Rules**, crea una regla con la siguiente expresión.

```text
starts_with(http.request.uri.path, "/_next/static/")
```

Selecciona **Eligible for cache** y conserva las directivas `Cache-Control` del origen cuando estén presentes. Esta ruta contiene los recursos versionados de la compilación.

## Imágenes públicas fijas

Para los archivos publicados en `public/`, se puede crear una segunda regla limitada a las imágenes conocidas.

```text
http.request.uri.path in {"/bt-192.png" "/bt-512.png" "/bt-mark.svg"}
```

Selecciona **Eligible for cache**. Si necesitas un TTL de borde explícito, empieza con una hora para estas imágenes y purga sus URL al reemplazarlas. Conserva el TTL del navegador definido por el origen.

No incluyas `/api/`, `/login`, páginas de administración, `/_next/image` ni `/sw.js` en estas reglas. Sus respuestas tienen ciclos de actualización distintos.

## Comprobación

Después de publicar las reglas, solicita dos veces una imagen o un recurso de `/_next/static/` y revisa la cabecera `CF-Cache-Status`. Puede aparecer `MISS` en la primera solicitud y `HIT` en las siguientes. Si no se almacena, revisa la coincidencia de la regla y las cabeceras del origen.

## Referencias

- [Disponibilidad y reglas de caché](https://developers.cloudflare.com/cache/how-to/cache-rules/)
- [Comportamiento predeterminado](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/)
- [Opciones de las reglas](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/)

## Reglas WAF / Bot Protection (Plan Gratuito)
- Activar **Bot Fight Mode** en *Security → Bots* para bloquear bots automáticos sin costo.
- Crear una regla personalizada (*Custom Rule*) en *Security → WAF* para aplicar `Managed Challenge` a tráfico sospechoso hacia `/api/admin/*` y `/api/auth/*`.

## Reglas de Rate Limiting (Plan Gratuito)
En *Security → WAF → Rate limiting rules*, configurar por IP:
- **`/api/public/*` y `/api/cola`:** máximo ~30 peticiones cada 10 segundos → acción `Block` / `Managed Challenge`.
- **`/login` y `/api/auth/*`:** máximo ~10 peticiones por minuto → acción `Block` temporal para frenar fuerza bruta.
