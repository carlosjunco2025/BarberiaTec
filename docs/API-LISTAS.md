# Listas de administración

Las rutas usan la sesión de administración existente. `page` empieza en 1 y `limit` vale 25 por defecto, con máximo 100. `q` admite hasta 100 caracteres en las listas de clientes y membresías. Una página posterior al final devuelve `items: []` y `hasMore: false`. Los valores inválidos devuelven 400 y un recurso inexistente devuelve 404.

## Clientes

`GET /api/admin/clientes?page=1&limit=25&q=` devuelve `{ items, page, limit, total, hasMore }`. Cada elemento contiene `id`, `name`, `whatsapp`, `notes`, `preferences`, `loyalty` y `completedVisits`. La lista no incluye citas.

`GET /api/admin/clientes/{id}/historial?page=1&limit=25` devuelve la misma estructura de paginación. Cada cita contiene `id`, `startAt`, `status`, `totalCents`, `service`, `barber` y `loyaltyEntry`. Las fechas se serializan en ISO y los importes `totalCents` están en céntimos.

## Membresías

`GET /api/admin/membresias?page=1&limit=25&q=` devuelve `{ items, page, limit, total, hasMore, stats }`. Cada elemento contiene `id`, `customerId`, `startsAt`, `endsAt`, `months`, `customer`, `plan`, `_count` y `balance`. `balance` incluye `cycle`, `used`, `allowance`, `until` y `available`. `stats` contiene `active`, `expiringIn7Days` y `totalUses` para toda la barbería, sin aplicar `q`.

`GET /api/admin/membresias/{id}/movimientos?tipo=pagos&page=1&limit=25` pagina los pagos. Usa `tipo=usos` para paginar los canjes. Ambas respuestas contienen `{ items, page, limit, total, hasMore }`.

Las operaciones `POST` existentes de membresías conservan su contrato. Las páginas actuales siguen usando sus consultas originales hasta que la interfaz integre estas rutas.
