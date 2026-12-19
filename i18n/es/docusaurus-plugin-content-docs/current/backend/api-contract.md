---
sidebar_position: 4
title: Contrato de API
description: Contrato HTTP v5 para comprobar, descargar y registrar actualizaciones de dispositivos Native Update.
keywords: [contrato API native-update, endpoints OTA, URL firmada, autenticación de claves API]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Contrato de API

Esta página define la comprobación de actualizaciones v5 para dispositivos y las rutas auxiliares del servicio alojado. Un backend propio puede implementar el mismo contrato de dispositivo. El pequeño ejemplo Express omite controles del servicio alojado y usa una ruta de subida distinta de la API de gestión. Los nombres de campos deben coincidir exactamente; cambiarlos puede romper el análisis de la respuesta en el SDK.

:::note Plano de dispositivos
Su **aplicación** usa estas rutas con una clave API de aplicación (`nu_app_…`). La publicación y gestión de versiones en el servicio alojado usan un token de acceso distinto (`nu_pat_…`); consulte la [API pública de gestión](/public-api/overview). Las dos familias de tokens no son intercambiables.
:::

## Convenciones

Use HTTPS para el servidor y las descargas. El SDK rechaza URL HTTP; el servidor local de inspección de la CLI no es un backend v5 para dispositivos. Las rutas de dispositivo se añaden a `serverUrl` de `NativeUpdate.initialize()`. En el servicio alojado use `https://nativeupdatebe.aoneahsan.com/api`; un servidor propio puede usar un origen sin `/api`.

Devuelva `200 OK` aunque no haya actualización: `available` distingue ese caso de un fallo. Reserve `4xx` y `5xx` para errores. En campos opcionales de caducidad use ISO 8601 con zona horaria.

## Autenticación

| Ruta | Credencial | Uso |
|---|---|---|
| `{serverUrl}/v1/updates/check` | Cabecera `X-API-Key` | Consulta del dispositivo. |
| `downloadUrl` firmado de la respuesta | Parámetros firmados en la URL | Descarga normal mediante el backend; el objeto subyacente de FilesHub es público si se divulga su URL directa. |
| API de gestión alojada | Token `nu_pat_…` | Publicación desde CLI o automatización. |

La clave de aplicación no puede subir ni publicar paquetes. Cada clave pertenece a una aplicación. El servicio alojado busca los 12 primeros caracteres (`key_prefix`) y compara el valor completo con `key_hash` mediante bcrypt; cada consulta posterior se limita al ID de la aplicación resuelta, nunca a un ID aportado por el cliente.

El límite predeterminado es 600 peticiones cada 15 minutos por clave, más un límite por ruta. Al superarlo se devuelve `429` con `Retry-After`. Una clave revocada se rechaza inmediatamente; una obsoleta aún funciona y genera un aviso; una caducada se rechaza. En un backend propio, no guarde claves en texto claro, separe desarrollo y producción y evite que una clave de una aplicación acceda a paquetes de otra.

## `GET /api/health`

Comprobación pública de disponibilidad, sin autenticación. El SDK no la utiliza; sirve a la supervisión y a las pruebas posteriores al despliegue.

```json
{ "status": "ok", "app": "Native Update", "env": "production", "time": "2026-05-11T12:34:56.000Z" }
```

Devuelve `200 OK`. Los cuatro campos son opcionales en un backend propio.

## `GET {serverUrl}/v1/updates/check`

`sync()` y `checkForUpdate()` llaman a esta ruta.

| Cabecera | Obligatoria | Uso |
|---|---|---|
| `X-API-Key` | Sí | Identifica la aplicación; ausente o inválida → `401`. |
| `X-Device-ID` | Sí | Identificador estable y opaco, derivado con hash del ID de plataforma; usado para MAU y distribución. Ausente → `400 MISSING_DEVICE_ID`. |
| `X-Current-Version` | Sí | Versión activa; si ya coincide con la última, no hay actualización. |
| `X-Platform` | Sí | `ios`, `android`, `web` o `all`; filtra paquetes por plataforma. |
| `X-App-Version` | No | Versión del binario de tienda para `minNativeVersion`. |

El parámetro opcional `channel` usa `production` por defecto; el SDK pasa `config.channel`.

**Sin actualización (`200`):**

```json
{ "available": false, "message": "No updates available" }
```

El SDK solo comprueba `available`. Puede no haber una versión en el canal, el dispositivo puede estar fuera del porcentaje de distribución, tener ya la versión más reciente, no coincidir con la plataforma del paquete o requerir un binario nativo más nuevo.

**Entrega suspendida por el plan (`200`, solo servicio alojado):**

```json
{ "available": false, "held": true, "code": "BILLING_HOLD", "version": "2.0.0", "message": "An update is available. Delivery is paused until the app's developer renews their Native Update plan." }
```

Desde 4.2.0 se expone como `held` y `heldMessage`; SDK anteriores lo interpretan como ausencia de actualización. Un servidor propio no necesita esta respuesta.

**Actualización disponible (`200`):**

```json
{
  "available": true,
  "version": "1.4.0",
  "bundleId": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "downloadUrl": "https://updates.example.com/v1/bundles/42/download?signature=…&expires=…",
  "checksum": "5f3a…b8d1",
  "signature": "AbCdEf…==",
  "signatureAlgorithm": "RSA-SHA256",
  "size": 1843921,
  "mandatory": false,
  "releaseNotes": "Bug fixes for the cart page.",
  "minNativeVersion": "1.0.0",
  "expiresAt": "2026-08-05T13:04:56.000Z",
  "delta": {
    "format": "NUDELTA/1", "fromVersion": "1.3.0",
    "patchUrl": "https://updates.example.com/v1/delta-patches/7/download?signature=…&expires=…",
    "patchSize": 241391, "patchChecksum": "9f40…2c31", "targetChecksum": "5f3a…b8d1"
  }
}
```

| Campo | Significado |
|---|---|
| `version` | Cadena SemVer obligatoria; debe conservarse idéntica tras instalar. |
| `bundleId` | UUID obligatorio, estable y único por paquete; las rutas de análisis lo usan. El servicio alojado genera UUIDv7. |
| `downloadUrl` | URL absoluta obligatoria; el backend alojado firma la ruta con duración configurable, normalmente 30 minutos, y el SDK no la renueva. Un backend propio puede tener otro control de acceso. El objeto subyacente de FilesHub sigue siendo público si se divulga su URL directa. |
| `checksum` | SHA-256 hexadecimal en minúsculas del ZIP; el SDK vuelve a calcularlo. |
| `signature` | Firma RSA-SHA256 del ZIP codificada en Base64, requerida por defecto y verificada con la clave pública incluida en el binario. El modo sin firma exige una opción explícita de desarrollo y no está disponible en binarios nativos de producción. |
| `signatureAlgorithm` | Si hay firma, debe ser exactamente `RSA-SHA256`. |
| `size` | Tamaño en bytes; determina el porcentaje de progreso. |
| `mandatory` | Metadato opcional, `false` por defecto. La aplicación decide cuándo descargar y aplicar; `sync()` nativo solo consulta. |
| `releaseNotes` | Texto opcional que el SDK pasa a la interfaz de actualización sin modificar. |
| `minNativeVersion` | Versión mínima del binario nativo; bloquea paquetes que necesiten código nativo ausente. |
| `expiresAt` | Caducidad informativa de la URL; el servidor la exige. |
| `delta` | Metadatos opcionales `NUDELTA/1`. Si falla la verificación del parche o del ZIP reconstruido, se usa `downloadUrl`. |

Errores: `400 MISSING_DEVICE_ID`, `401` por clave ausente, revocada o caducada, y `429` por límite de peticiones. Formato:

```json
{ "error": { "code": "MISSING_DEVICE_ID", "message": "X-Device-ID header is required" } }
```

## `GET /v1/bundles/{build}/download` firmado

Transmite el ZIP. La URL incluye `signature`, `expires` y datos firmados como `app_id`, `checksum` y `device`. No necesita cabeceras adicionales del SDK. La respuesta incluye `X-Bundle-Checksum` y `Content-Length`, utilizados para reanudar descargas.

- `200 OK`: bytes del ZIP, `Content-Type: application/zip` y `Content-Disposition: attachment; filename="bundle-<version>.zip"`.
- `403 Forbidden`: firma ausente, inválida o caducada; `app_id` o `checksum` de la URL no coinciden con el registro. Esto impide que una URL modificada dé acceso a otro paquete.
- `404 Not Found`: el archivo ya no está en el almacenamiento.

Las URL del servicio alojado duran 30 minutos. En un servidor propio, use una duración al menos similar: cinco minutos resultaron insuficientes para descargas móviles lentas de más de 20 MB.

## `POST /api/v1/analytics/mau`

Registro de usuarios activos mensuales al entrar la aplicación en primer plano, con limitación de frecuencia. Usa `X-API-Key`, `X-Device-ID`, `X-Platform`, `X-App-Version` y `X-Bundle-Version`; no necesita cuerpo. Devuelve:

```json
{ "success": true, "recorded_at": "2026-05-11T12:34:56.000Z" }
```

Sin `X-Device-ID`, devuelve `400 MISSING_DEVICE_ID`. El SDK ignora fallos de red de esta ruta y nunca bloquea una actualización por ellos. Responda `200` con rapidez; si no puede guardar el evento durante la petición, envíelo a una cola.

## `POST /api/v1/analytics/download`

Registra el resultado de cada descarga. Cabeceras: `X-API-Key`, `X-Device-ID`, `X-Platform`, `X-App-Version`.

```json
{ "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa", "status": "complete", "error": null }
```

`bundle_id` es el UUID obligatorio de la comprobación; `status` es `complete` o `failed`; `error` es texto opcional de hasta 500 caracteres cuando falla. Devuelve `200 {"success": true}` o `404 BUILD_NOT_FOUND` si el ID no pertenece a la aplicación. El servicio alojado aumenta `builds.downloads_count` en las descargas correctas; un backend propio puede llevar otro contador.

## `POST /api/v1/analytics/install`

Registra una instalación correcta, fallida o revertida. Usa las mismas cabeceras que la ruta de descarga.

```json
{ "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa", "status": "complete", "error": null, "previous_version": "1.3.9" }
```

`status` admite `complete`, `failed` o `rollback`. La reversión ocurre tras detectar un fallo de inicio. `error` es opcional, de hasta 500 caracteres; `previous_version`, opcional, admite hasta 50. Devuelve `200 {"success": true}` o `404 BUILD_NOT_FOUND`. El servicio alojado actualiza `builds.installs_count` y `builds.rollbacks_count`; el dashboard muestra esos contadores.

Respuesta:

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null,
  "previous_version": "1.3.9"
}
```

## Formato de errores

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable explanation" } }
```

`code` es estable y puede usarse en condiciones (`MISSING_DEVICE_ID`, `BUILD_NOT_FOUND`, `INVALID_API_KEY`, `RATE_LIMITED`, `SIGNATURE_VERIFICATION_FAILED`); `message` puede cambiar, así que no lo analice como contrato. Consulte los [códigos de error del SDK](/reference/sdk/security/error-codes) antes de crear uno nuevo.

## Nombres exactos de campos

No sustituya `version` por `latestVersion`, `downloadUrl` por `url` ni `checksum` por `sha256`. El SDK espera los nombres del servicio alojado.

| Campo | Tipo |
|---|---|
| `available` | boolean |
| `version` | string |
| `bundleId` | string, UUID |
| `downloadUrl` | string, URL absoluta |
| `checksum` | string, SHA-256 hexadecimal |
| `signature` | string, RSA-SHA256 en Base64 |
| `size` | number, bytes |
| `mandatory` | boolean |
| `releaseNotes` | string |
| `minNativeVersion` | string, SemVer |
| `expiresAt` | string, ISO 8601 |

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
