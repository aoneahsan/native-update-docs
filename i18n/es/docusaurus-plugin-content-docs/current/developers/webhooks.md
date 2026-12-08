---
title: Webhooks
description: Native Update envía peticiones POST firmadas cuando cambian versiones, aplicaciones o claves. Eventos, verificación, reintentos y registros.
topics: [desarrolladores, webhooks, standard webhooks]
keywords: [webhooks de native-update, eventos OTA, verificar firma Node, verificar firma PHP]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Webhooks

Un webhook es una petición `POST` firmada que Native Update envía a su servidor cuando ocurre un evento que usted eligió: llega un paquete, cambia un despliegue o se revoca una clave. Su servidor verifica la firma, responde `2xx` y ejecuta la acción que corresponda.

## Añadir una dirección {#add}

1. Abra **Webhooks** en el área para desarrolladores del dashboard y elija **Añadir una dirección**.
2. Indique una URL `https://` de su servidor y, si desea, una nota descriptiva.
3. Seleccione al menos un evento.
4. Copie el secreto de firma (`whsec_…`) a la configuración de su servidor. Recibirá un correo de confirmación.
5. Pulse **Enviar una prueba** y consulte el resultado en el registro de entregas.

Como se muestra un secreto, añadir una dirección exige un inicio de sesión de los últimos 10 minutos y, si está activada la [verificación en dos pasos](/developers/two-step-sign-in), un código del autenticador. Volver a mostrar el secreto exige lo mismo.

## Petición enviada {#request}

Todas las peticiones son `POST`, con `content-type: application/json`, `user-agent: NativeUpdate-Webhooks/1.0` y tres cabeceras de [Standard Webhooks](https://www.standardwebhooks.com):

| Cabecera | Contenido |
|---|---|
| `webhook-id` | ID del evento, estable entre reintentos y al usar **Enviar de nuevo**; úselo para descartar duplicados. |
| `webhook-timestamp` | Momento del intento en segundos Unix. |
| `webhook-signature` | `v1,` más HMAC-SHA256 en Base64 de `id.timestamp.body`. Durante 24 horas tras rotar el secreto contiene dos firmas separadas por un espacio. |

El cuerpo tiene siempre `type`, `timestamp` y `data`. Solo se envían los campos previstos para cada tipo de evento; una columna nueva de nuestra base de datos no llega accidentalmente a su servidor.

```json
{ "type": "build.rolled_out", "timestamp": "2026-11-21T09:30:00Z", "data": { "id": 1842, "version": "4.2.1" } }
```

## Verificar la firma {#verify}

Verifique el cuerpo **sin procesar**, exactamente como llegó, antes de interpretar JSON. Rechace marcas de tiempo separadas más de cinco minutos del reloj del servidor para impedir reproducciones. Una [biblioteca Standard Webhooks](https://github.com/standard-webhooks/standard-webhooks) acepta el secreto `whsec_` sin cambios. Los ejemplos siguientes no requieren paquetes adicionales.

### Node {#verify-node}

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Returns true when the request carries a valid Native Update signature. */
export function verifyNativeUpdate(rawBody, headers, secret, toleranceSeconds = 300, now = Date.now()) {
  const id = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  const signatures = headers['webhook-signature'];
  if (!id || !timestamp || !signatures) return false;

  const age = Math.abs(Math.floor(now / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > toleranceSeconds) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest();

  return signatures.split(' ').some((entry) => {
    const [version, value] = entry.split(',');
    if (version !== 'v1' || !value) return false;
    const given = Buffer.from(value, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
```

En Express, lea el cuerpo sin procesar solo en esa ruta: `app.post('/hooks/native-update', express.raw({ type: 'application/json' }), …)` y pase `req.body.toString('utf8')`.

### PHP {#verify-php}

```php
<?php

/** True when the request carries a valid Native Update signature. */
function verify_native_update(string $rawBody, array $headers, string $secret, int $tolerance = 300, ?int $now = null): bool
{
    $id = $headers['webhook-id'] ?? '';
    $timestamp = $headers['webhook-timestamp'] ?? '';
    $signatures = $headers['webhook-signature'] ?? '';
    if ($id === '' || $timestamp === '' || $signatures === '' || ! ctype_digit($timestamp)) {
        return false;
    }
    if (abs(($now ?? time()) - (int) $timestamp) > $tolerance) {
        return false;
    }

    $key = base64_decode(substr($secret, strlen('whsec_')), true);
    if ($key === false) {
        return false;
    }
    $expected = base64_encode(hash_hmac('sha256', $id.'.'.$timestamp.'.'.$rawBody, $key, true));

    foreach (explode(' ', $signatures) as $entry) {
        [$version, $value] = array_pad(explode(',', $entry, 2), 2, '');
        if ($version === 'v1' && hash_equals($expected, $value)) {
            return true;
        }
    }

    return false;
}
```

Llame a la función con `file_get_contents('php://input')` y las cabeceras en minúsculas mediante `array_change_key_case(getallheaders())`. En Laravel use `$request->getContent()` y `$request->header('webhook-id')`.

### Compruebe con un resultado conocido {#test-vector}

Ambas funciones devuelven `true` para esta petición generada por el firmante de Native Update. El secreto es público y procede de la especificación Standard Webhooks; nunca fue un secreto real. Pase `now` como `1795253400000` en Node o `1795253400` en PHP, porque la marca de tiempo ya pasó.

| Campo | Valor |
|---|---|
| Secreto | `whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw` |
| `webhook-id` | `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X` |
| `webhook-timestamp` | `1795253400` |
| `webhook-signature` | `v1,gf0AyTWi1a0jE8qqq3UehYGYB+rSErV+FnUry1JzDCs=` |

Cuerpo, byte por byte:

```json
{"type":"webhook.test","timestamp":"2026-11-21T09:30:00Z","data":{"address":"wh_k3v9q2m8x1p7r4tz","message":"A test from Native Update. Your server checked its signature if it answers 2xx."}}
```

Si cambia un carácter del cuerpo, ambas funciones deben devolver `false`.

## Eventos {#events}

Cada muestra representa el cuerpo completo. Los ID, fechas y contadores son ejemplos.

### `build.uploaded` {#build-uploaded}

Se recibió un paquete y empezaron sus comprobaciones. Si termina bien enseguida, se emite después `build.rolled_out`.

```json
{
  "type": "build.uploaded",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "processing",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.rolled_out` {#build-rolled-out}

El paquete superó las comprobaciones y ya puede entregarse a los dispositivos del canal.

```json
{
  "type": "build.rolled_out",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.failed` {#build-failed}

El paquete no pasó las comprobaciones, por ejemplo, por una firma incorrecta.

```json
{
  "type": "build.failed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.promoted` {#build-promoted}

Se copió una versión a otro canal. `data` contiene la versión nueva y `promoted_from_id` identifica la original.

```json
{
  "type": "build.promoted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.rollout_changed` {#build-rollout-changed}

Una persona o la pausa automática tras inicios fallidos amplió, redujo, pausó o reanudó la distribución. Una pausa se representa con `status: "paused"`.

```json
{
  "type": "build.rollout_changed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 40,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 318,
    "install_count": 301,
    "rollback_count": 2,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.deleted` {#build-deleted}

Se eliminó una versión. `data` muestra cómo era antes de borrarla.

```json
{
  "type": "build.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `app.created` {#app-created}

Se creó una aplicación.

```json
{
  "type": "app.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `app.deleted` {#app-deleted}

Se eliminó una aplicación junto a sus versiones y claves. No se envían eventos `build.deleted` ni de clave por cada elemento eliminado.

```json
{
  "type": "app.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `api_key.created` {#api-key-created}

Se creó una clave `nu_app_` para una aplicación. El secreto completo nunca aparece en el webhook.

```json
{
  "type": "api_key.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.rotated` {#api-key-rotated}

La clave recibió un secreto nuevo y el anterior dejó de funcionar inmediatamente. `key_preview` muestra el comienzo del nuevo.

```json
{
  "type": "api_key.rotated",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_4b7e90c2f15da...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.revoked` {#api-key-revoked}

Se revocó la clave y dejó de funcionar inmediatamente.

```json
{
  "type": "api_key.revoked",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "revoked",
    "restrictions": null,
    "last_used_at": "2026-11-21T11:40:03+00:00",
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `webhook.test` {#webhook-test}

Solo se envía a la dirección elegida al pulsar **Enviar una prueba**.

```json
{
  "type": "webhook.test",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "address": "wh_k3v9q2m8x1p7r4tz",
    "message": "A test from Native Update. Your server checked its signature if it answers 2xx."
  }
}
```

## Respuestas, reintentos y desactivación {#retries}

- **Entrega correcta:** cualquier respuesta `2xx` en diez segundos.
- **Fallo:** cualquier otra respuesta, incluida una redirección, que no se sigue. Solo se conserva el estado y los primeros 4 KB del cuerpo, nunca las cabeceras.
- **Reintentos:** ocho intentos en total: inmediato y luego tras 5 segundos, 5 minutos, 30 minutos, 2 horas, 5 horas, 10 horas y otras 10 horas. Todos conservan el mismo `webhook-id`.
- **`410 Gone`:** desactiva la dirección de inmediato.
- **Cinco días consecutivos de fallos:** también la desactivan. En ambos casos recibe un correo con la última respuesta y el número de eventos no entregados.

Al **reactivar** se vuelve a comprobar la dirección y se envían eventos nuevos. Los eventos ocurridos mientras estaba desactivada figuran en el registro; puede usar **Enviar de nuevo** conservando su `webhook-id` original.

## Pausar {#pause}

**Pausar** deja de enviar sin eliminar la dirección. Los eventos ocurridos durante la pausa quedan registrados como **omitidos** y no se entregan; después de **Reanudar** puede reenviarlos desde el registro. Las direcciones pausadas o desactivadas siguen contando para el límite de su plan.

## Nuevo secreto de firma {#rotate}

**Crear un secreto nuevo** genera otro `whsec_…`. Durante 24 horas cada petición incluye dos firmas, una por secreto, para que pueda actualizar el servidor sin perder entregas. Después solo se utiliza el nuevo.

## Direcciones rechazadas {#refused}

Native Update valida la dirección al añadirla y antes de cada envío; solo se conecta a las direcciones verificadas:

- Solo `https://`, puerto 443 u 8443 y un máximo de 2048 caracteres.
- Sin usuario ni contraseña en la URL; autentique con la firma.
- Sin direcciones locales o privadas: loopback, rangos privados, link-local y metadatos de nube, NAT de operador, rangos de documentación y multidifusión, IPv4 oculto en IPv6 ni hosts numéricos como `2130706433`. También se rechaza un nombre si alguna IP a la que resuelve pertenece a esos rangos.
- Sin hosts propios de Native Update ni nombres `localhost`, `.local` o `.internal`.

Un envío rechazado cuenta como fallo y no lee nada de esa dirección.

## Registro de entregas {#log}

La página **Webhooks** muestra las últimas 50 peticiones. Puede filtrar por dirección y resultado (entregada, fallida, en espera u omitida). Para cada una se muestra el cuerpo enviado, el estado de respuesta, el tiempo de respuesta y el siguiente intento. Los registros se conservan 30 días.
