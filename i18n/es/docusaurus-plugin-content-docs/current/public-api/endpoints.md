---
sidebar_position: 2
title: API pública — Endpoints
description: Rutas de la API pública de gestión de Native Update para aplicaciones, versiones, claves, copias de seguridad y trabajos.
keywords: [API de native-update, subir paquetes OTA, crear aplicación, claves API, distribución gradual]
last_update:
  date: 2026-07-23
  author: Native Update team
---

# Endpoints

URL base: `https://nativeupdatebe.aoneahsan.com/api/public/v1`. Todas las peticiones llevan `Authorization: Bearer nu_pat_…`.

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
export NU=https://nativeupdatebe.aoneahsan.com/api/public/v1
```

`{app}` acepta el ID numérico o el `app_id` generado al crear la aplicación, por ejemplo `07a6b603-fefc-4d0d-941e-8989a59ca780`. Use `app_id` en CI: permanece estable mientras exista esa aplicación. El valor `com.example.app` es su `bundle_id`; una aplicación nueva recibe otro `app_id`.

## Token

### `GET /token`

Consulte primero el alcance y permisos del token, especialmente antes de borrar datos. La respuesta identifica `name`, `permissions`, `all_apps`, `apps`, `last_used_at`, `expires_at` y `created_at`. `all_apps: true` incluye también aplicaciones que usted cree después; la lista `apps` solo refleja el estado actual. El secreto nunca vuelve a mostrarse aquí.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" "$NU/token"
```

Respuesta:

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "all_apps": false,
  "apps": [{ "id": 12, "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780", "name": "Example" }],
  "last_used_at": "2026-07-16T09:12:44+00:00",
  "expires_at": null,
  "created_at": "2026-07-16T08:00:00+00:00"
} }
```

## Aplicaciones

### `GET /apps`

Lista las aplicaciones que el token puede gestionar, con paginación de 20 por defecto y máximo 50.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" "$NU/apps?per_page=50"
```

### `GET /apps/{app}`

Devuelve el registro de la aplicación: `id`, `app_id`, `bundle_id`, `name`, `platform`, `platforms`, `channels` y `created_at`.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780"
```

Respuesta:

```json
{ "data": {
  "id": 12,
  "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780",
  "bundle_id": "com.example.app",
  "name": "Example",
  "platform": "android",
  "platforms": ["android", "ios"],
  "channels": ["production", "staging"],
  "created_at": "2026-06-01T10:00:00+00:00"
} }
```

### `POST /apps` — crear

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example","bundle_id":"com.example.app","platform":"both"}' \
  "$NU/apps"
```

| Campo | Obligatorio | Detalle |
|---|---|---|
| `name` | Sí | Nombre visible. |
| `bundle_id` | No | Identificador de paquete en DNS inverso; único en la plataforma e inmutable después. |
| `platform` | No | `ios`, `android` o `both` (predeterminado). |
| `description` | No | Texto libre. |

Devuelve `201`. Un token limitado a aplicaciones concretas incorpora automáticamente la aplicación que acaba de crear. `409 BUNDLE_ID_TAKEN` indica un identificador ocupado; `422 APP_LIMIT_REACHED`, límite del plan.

### `PATCH /apps/{app}` — editar

Puede cambiar `name`, `platform` y `description`; **no** `bundle_id`. Devuelve `200` con el registro actualizado.

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example (renamed)","platform":"android"}' \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780"
```

### `DELETE /apps/{app}`

Exige el permiso `apps.delete`; sin él devuelve `403 TOKEN_PERMISSION_DENIED`. La eliminación es permanente y también borra las versiones y claves API de la aplicación. Devuelve `{"data":{"deleted":true,"id":12}}`.

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

Respuesta:

```json
{ "data": { "deleted": true, "id": 12 } }
```

## Versiones

### `GET /apps/{app}/builds`

Lista de la más reciente a la más antigua. Admite `channel` (`production`, `staging`, `development`), `status` (`uploading`, `processing`, `active`, `archived`, `failed`, `paused`), `per_page` de 1 a 50 (20 por defecto) y `page`. Un filtro desconocido devuelve `422`.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds?channel=production&status=active"
```

### `GET /apps/{app}/builds/{build}`

Devuelve el registro con `id`, `version`, `channel`, `status`, `checksum`, `checksum_algorithm`, `signature`, `file_size`, `release_notes`, `min_native_version`, `payload_type`, `rollout_percentage`, `mandatory`, `promoted_from_id` y `created_at`.

Respuesta:

```json
{ "data": {
  "id": 42,
  "version": "1.2.0",
  "channel": "production",
  "status": "active",
  "checksum": "e3b0c44298fc1c14…",
  "checksum_algorithm": "SHA-256",
  "signature": "…",
  "file_size": 2438012,
  "release_notes": "Bug fixes",
  "min_native_version": null,
  "payload_type": "web_bundle",
  "rollout_percentage": 100,
  "mandatory": false,
  "promoted_from_id": null,
  "created_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/builds` — subir

Siempre entra en cola. Devuelve `202` con `job_id`, `status_url` y el registro inicial de `build`; consulte [Trabajos en cola](/public-api/async-jobs).

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" \
  -F "channel=production" -F "rollout_percentage=10" \
  -F "signature=<firma RSA-SHA256 en Base64>" \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds"
```

| Campo | Obligatorio | Detalle |
|---|---|---|
| `file` | Sí | ZIP de hasta 100 MB por defecto. |
| `version` | Sí | SemVer estricto, como `1.2.0`; debe superar la versión activa del canal. |
| `channel` | Sí | `production`, `staging` o `development`. |
| `release_notes` | No | Hasta 5000 caracteres. |
| `min_native_version` | No | Versión nativa mínima. |
| `payload_type` | No | `web_bundle` por defecto para código Capacitor o React Native; `assets` para archivos que lee una aplicación Android o Flutter, nunca código. Solo se ofrece al SDK un tipo que pueda aplicar. |
| `rollout_percentage` | No | 1–100; predeterminado 100. |
| `mandatory` | No | Metadato de obligatoriedad, `false` por defecto. La aplicación decide cómo imponerlo; el SDK no instala automáticamente. |
| `signature` | No | Firma separada RSA-SHA256 de los bytes del paquete, en Base64, desde 4.1.0. |

:::tip Dos formas de firmar
Si la aplicación tiene una clave de firma en el servidor, este firma los paquetes. Si firma localmente con `native-update bundle sign`, envíe la firma y mantenga la clave privada en su entorno; la firma enviada tiene prioridad. La CLI `deploy` detecta el `.sig` junto al ZIP y rechaza una suma que no cubra los bytes enviados. El servidor **no verifica** la firma local porque no posee la clave pública incluida en su binario; el dispositivo la verifica y rechaza una firma incorrecta. Antes de 4.1.0 no se podía enviar esta firma.
:::

Antes de crear el trabajo, `409 VERSION_ALREADY_EXISTS` rechaza una versión duplicada y `422 VERSION_NOT_NEWER` una versión inferior o igual a la activa del canal. Así se evitan rebajas accidentales y reutilizar una versión ya corregida.

Respuesta:

```json
{ "data": {
  "job_id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

### `PATCH /apps/{app}/builds/{build}` — pausar, reanudar o archivar

Admite `status: active | paused | archived`, `release_notes` de hasta 5000 caracteres, `min_native_version` como texto o `null`, y `mandatory` booleano. Solo se entregan versiones `active`; una pausa afecta a la siguiente comprobación. Activar una versión aún `uploading`, `processing` o `failed` devuelve `422 BUILD_NOT_READY`: debe terminar el trabajo de subida.

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" -d '{"status":"paused"}' \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42"
```

### `POST /apps/{app}/builds/{build}/promote`

Copia una versión a otro canal sin subirla otra vez; el registro nuevo comparte el objeto almacenado y `promoted_from_id` señala al original. Devuelve `201`; usar el mismo canal devuelve `422 ALREADY_IN_CHANNEL`.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" -d '{"target_channel":"production"}' \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/promote"
```

### `PATCH /apps/{app}/builds/{build}/rollout`

Envíe `rollout_percentage` de 0 a 100, `enabled` booleano o ambos. Por ejemplo, avance 10 → 25 → 50 → 100; `0` detiene la distribución. `enabled: false` la pausa sin cambiar el porcentaje; al reanudar conserva ese valor.

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" -d '{"rollout_percentage":25}' \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/rollout"
```

### `DELETE /apps/{app}/builds/{build}`

Exige `builds.delete` o devuelve `403 TOKEN_PERMISSION_DENIED`. La eliminación es permanente; el objeto se limpia en segundo plano. Una versión promovida a otro canal sigue funcionando porque la limpieza respeta el objeto compartido.

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

## Claves API de aplicación

Las claves `nu_app_…` autentican el plugin en el plano de dispositivos. El secreto completo solo aparece al crear, rotar o revelar una clave.

### `GET /apps/{app}/api-keys`

Lista campos seguros: `id`, `name`, `key_preview`, `status`, `recoverable`, `restrictions`, `unrestricted`, `blocked_count`, `last_blocked_at`, `last_blocked_reason`, `last_used_at`, `rotated_at`, `created_at`. Nunca devuelve secretos.

Respuesta:

```json
{ "data": [ {
  "id": 5,
  "name": "production",
  "key_preview": "nu_app_9f…c2",
  "status": "active",
  "recoverable": true,
  "restrictions": { "origins": ["https://app.example.com"] },
  "unrestricted": false,
  "blocked_count": 0,
  "last_blocked_at": null,
  "last_blocked_reason": null,
  "last_used_at": "2026-07-16T09:00:00+00:00",
  "rotated_at": null,
  "created_at": "2026-06-01T10:00:00+00:00"
} ] }
```

### `POST /apps/{app}/api-keys` — crear

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" -d '{"name":"production"}' \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys"
```

Devuelve `201` y `plaintext_key`. Solo se permiten **tres claves activas** por aplicación (`422 MAX_KEYS_REACHED`); demasiadas acciones en el período devuelven `429 KEY_ACTION_RATE_LIMITED` y `Retry-After`.

Respuesta:

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `GET /apps/{app}/api-keys/{key}`

Devuelve una clave con los mismos campos seguros de la lista, sin el secreto.

### `POST /apps/{app}/api-keys/{key}/rotate`

Genera un secreto nuevo, invalida inmediatamente el antiguo y devuelve `200` con `plaintext_key`.

Respuesta:

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `POST /apps/{app}/api-keys/{key}/reveal`

Recupera el texto de una clave recuperable y devuelve `200` con `plaintext_key`. Una clave anterior a esa capacidad devuelve `409 PLAINTEXT_UNAVAILABLE`; rótela para obtener otro secreto copiable.

Respuesta:

```json
{ "data": { "id": 6, "plaintext_key": "nu_app_…" } }
```

### `PATCH /apps/{app}/api-keys/{key}/restrictions`

Restringe clientes o elimina todas las restricciones con un **cuerpo vacío**, dejando la clave utilizable desde cualquier origen. Devuelve `200` con la clave actualizada. Consulte [Restringir claves API](/how-to/restrict-api-keys).

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"origins":["https://app.example.com","https://*.example.com"],"android":[{"package_name":"com.example.app","sha256":["AB:CD:…"]}],"ios":[{"bundle_id":"com.example.app"}]}' \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys/6/restrictions"
```

`origins` exige coincidencia exacta de esquema y puerto; permite host exacto o comodín `https://*.example.com`. HTTP solo para hosts locales. `android` acepta `package_name`, `sha256?: []`, `sha1?: []`; `ios`, `bundle_id` y `team_id?`.

### `POST /apps/{app}/api-keys/{key}/revoke` y `/deprecate`

`revoke` desactiva inmediatamente; `deprecate` marca la clave para retirarla sin impedir su uso. Ambas devuelven `200` con la clave actualizada.

### `DELETE /apps/{app}/api-keys/{key}`

Exige `keys.delete`; en otro caso `403 TOKEN_PERMISSION_DENIED`. Devuelve `{"data":{"deleted":true,"id":6}}`. Una clave ausente devuelve `404 KEY_NOT_FOUND`.

Respuesta:

```json
{ "data": { "deleted": true, "id": 6 } }
```

## Clave de firma del servidor

Cada aplicación puede tener como máximo una clave de firma activa. La API solo devuelve la **clave pública** y su huella; la privada nunca sale del servidor.

### `GET /apps/{app}/signing-key`

Sin clave devuelve `200 {"data":{"configured":false}}`, no `404`. Con clave devuelve `configured: true`, `id`, `name`, `public_key`, `fingerprint`, `status`, `created_at` y `rotated_at`.

Respuesta:

```json
{ "data": { "configured": false } }
```

```json
{ "data": {
  "configured": true,
  "id": 3,
  "name": "release",
  "public_key": "-----BEGIN PUBLIC KEY-----\n…",
  "fingerprint": "e3b0c44298fc1c14…",
  "status": "active",
  "created_at": "2026-06-01T10:00:00+00:00",
  "rotated_at": null
} }
```

### `POST /apps/{app}/signing-key` — crear

Acepte un nombre en JSON; devuelve `201`. Si ya existe una clave, devuelve `409 SIGNING_KEY_EXISTS` y debe rotarla.

### `POST /apps/{app}/signing-key/rotate`

Devuelve `200` con la nueva clave pública. Sin clave activa que rotar, devuelve `409 NO_ACTIVE_SIGNING_KEY`; créela primero.

## Copia del keystore

Puede guardar una copia ZIP del keystore de firma Android para recuperarla desde otra máquina o CI. El archivo tiene visibilidad **privada** y solo se transmite por la API; nunca se expone una URL pública.

### `GET /apps/{app}/keystore`

Sin copia devuelve `{"data":{"configured":false}}`. Si existe, devuelve metadatos: `configured`, `original_name`, `size_bytes`, `sha256`, `uploaded_at`.

Respuesta:

```json
{ "data": { "configured": false } }
```

```json
{ "data": {
  "configured": true,
  "original_name": "example-release.zip",
  "size_bytes": 4821,
  "sha256": "e3b0c44298fc1c14…",
  "uploaded_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/keystore` — subir o sustituir

Envíe `file` multipart, obligatorio, **ZIP de hasta 10 MB**. Otra subida sustituye la copia anterior. Devuelve `201` con metadatos; otro tipo de archivo devuelve `422 KEYSTORE_MUST_BE_ZIP`.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./example-release.zip" \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore"
```

### `GET /apps/{app}/keystore/download`

Transmite el ZIP como `application/zip` desde almacenamiento privado a través del backend. Sin copia devuelve `404 KEYSTORE_NOT_FOUND`.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" -o keystore.zip \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore/download"
```

### `DELETE /apps/{app}/keystore`

Elimina la copia y devuelve `{"data":{"deleted":true}}`.

Respuesta:

```json
{ "data": { "deleted": true } }
```

## Trabajos

### `GET /jobs/{jobId}`

Devuelve `id`, `type`, `status`, `attempts`, `result`, `error`, `status_url`, `queued_at` y `finished_at`. Un trabajo es visible para cualquier token que gestione su aplicación; rotar un token no deja sin seguimiento una publicación en curso.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" "$NU/jobs/01hq2xk8…"
```

Respuesta:

```json
{ "data": {
  "id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "type": "build.process",
  "status": "completed",
  "attempts": 1,
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" },
  "error": null,
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "queued_at": "2026-07-16T09:00:00+00:00",
  "finished_at": "2026-07-16T09:00:12+00:00"
} }
```

## Errores

| Estado | Código | Significado |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN` | No se envió token. |
| 401 | `INVALID_ACCESS_TOKEN_FORMAT` | No tiene formato `nu_pat_…`; `nu_app_…` corresponde al dispositivo. |
| 401 | `INVALID_ACCESS_TOKEN_CHECKSUM` | Token truncado o mal escrito. |
| 401 | `ACCESS_TOKEN_NOT_FOUND` | Desconocido o revocado. |
| 401 | `ACCESS_TOKEN_INVALID` | Caducado. |
| 403 | `ACCOUNT_SUSPENDED` | La cuenta a la que pertenece el token está suspendida. |
| 403 | `TOKEN_PERMISSION_DENIED` | Falta un permiso optativo (`builds.delete`, `apps.delete`, `keys.delete`); consulte `details.required_permission`. |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | No existe o queda fuera del alcance del token. |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | Conflicto o condición previa incumplida. |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | Operación semánticamente rechazada. |
| 429 | `KEY_ACTION_RATE_LIMITED` | Límite de 120/min, 30 subidas/h o acciones por clave; respete `Retry-After`. |
| 500 | `UPLOAD_FAILED` | No pudo aceptarse el paquete para procesarlo. |
