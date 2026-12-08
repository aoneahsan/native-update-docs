---
sidebar_position: 3
title: Live Update — Tipos
description: Referencia de los tipos TypeScript de la API Live Update de native-update, con los campos de cada interfaz.
keywords: [tipos de native-update, BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, ValidationResult]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — Tipos

Esta página documenta cada interfaz TypeScript utilizada por los métodos de Live Update. Las tablas indican el tipo, si el campo es obligatorio y su función. Todos los tipos se exportan desde la raíz del paquete:

```typescript
import type {
  BundleInfo, SyncOptions, SyncResult, DownloadOptions, DeleteOptions,
  LatestVersion, CheckForUpdateResult, DownloadUpdateOptions,
  ValidateOptions, ValidationResult,
} from 'native-update';
```

## `SyncOptions`

Argumento opcional de [`sync()`](./methods.md#syncoptions). `channel` selecciona el canal para esta comprobación. `updateMode` se acepta por compatibilidad, pero no hace que `sync()` instale el paquete en Android o iOS.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `channel` | `string` | No | Sustituye el canal configurado solo para esta sincronización. |
| `updateMode` | [`UpdateMode`](./enums.md#updatemode) | No | Sustituye `updateStrategy` solo para esta sincronización. |

```typescript
const opts: SyncOptions = { channel: 'beta', updateMode: UpdateMode.IMMEDIATE };
```

## `SyncResult`

Resultado de [`sync()`](./methods.md#syncoptions). `status` es la señal principal.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `status` | [`SyncStatus`](./enums.md#syncstatus) | Sí | `UP_TO_DATE`, `UPDATE_AVAILABLE`, `UPDATE_INSTALLED` o `ERROR`. |
| `version` | `string` | No | Versión del paquete nuevo, cuando corresponda. |
| `description` | `string` | No | Notas de versión del servidor. |
| `mandatory` | `boolean` | No | `true` si el servidor marcó la actualización como obligatoria. |
| `error` | `UpdateError` | No | Solo se rellena cuando `status === ERROR`. |

```typescript
const result: SyncResult = await NativeUpdate.sync();
// En Android e iOS: { status: 'UPDATE_AVAILABLE', version: '1.2.4', mandatory: false }
```

## `DownloadOptions`

Argumento obligatorio de [`download()`](./methods.md#downloadoptions). Úselo cuando necesite controlar qué paquete se descarga, por ejemplo en CI o con una CDN externa.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `url` | `string` | Sí | URL HTTPS del paquete; se rechaza HTTP. |
| `version` | `string` | Sí | Versión SemVer del paquete. |
| `checksum` | `string` | Sí | Resumen hexadecimal calculado con el `checksumAlgorithm` configurado. |
| `signature` | `string` | Si `requireSignature: true` | Firma Base64 de los bytes del paquete firmado. |
| `maxRetries` | `number` | No | Sustituye el número predeterminado de reintentos para esta llamada. |
| `timeout` | `number` | No | Sustituye el tiempo de espera predeterminado, en ms. |

## `DownloadUpdateOptions`

Argumento opcional de [`downloadUpdate()`](./methods.md#downloadupdateoptions). Sin argumentos, descarga la versión más reciente del canal configurado.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `version` | `string` | No | Versión específica que se descargará. |
| `url` | `string` | No | Sustituye la URL devuelta por el servidor. |
| `checksum` | `string` | Condicional | Obligatorio si se sustituye `url`. |
| `signature` | `string` | Condicional | Obligatorio si se sustituye `url` y `requireSignature: true`. |
| `onProgress` | `(event: DownloadProgressEvent) => void` | No | Función de progreso para esta llamada; recibe los mismos datos que el evento `downloadProgress`. |

## `BundleInfo`

Información canónica sobre un paquete. La devuelven `download()`, `downloadUpdate()`, `current()` y `list()`; también se pasa a `set()`.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `bundleId` | `string` | Sí | Identificador estable. El paquete original incluido en el binario usa `bundleId: 'default'`. |
| `version` | `string` | Sí | Versión SemVer. |
| `path` | `string` | Sí | Ruta del directorio descomprimido en el dispositivo. |
| `downloadTime` | `number` | Sí | Momento de finalización de la descarga, en milisegundos Unix. |
| `size` | `number` | Sí | Tamaño del paquete en bytes. |
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | Sí | `PENDING`, `DOWNLOADING`, `READY`, `ACTIVE` o `FAILED`. |
| `checksum` | `string` | Sí | Suma de comprobación verificada del paquete almacenado. |
| `signature` | `string` | No | Presente si el paquete estaba firmado. |
| `verified` | `boolean` | Sí | `true` si pasaron las verificaciones de suma de comprobación y, cuando se exige, de firma. |
| `metadata` | `Record<string, unknown>` | No | Metadatos libres definidos por su backend, como notas de versión, autor o número de compilación. |

```typescript
const current: BundleInfo = await NativeUpdate.current();
// {
//   bundleId: 'b_2026_04_18_a1f', version: '1.2.4',
//   path: '/data/data/com.you.app/bundles/b_2026_04_18_a1f',
//   downloadTime: 1745000000000, size: 4_521_633,
//   status: 'ACTIVE', checksum: '7e1b…', signature: 'MEUC…',
//   verified: true,
//   metadata: { author: 'ci-bot', notes: 'Hotfix payment redirect' }
// }
```

## `DeleteOptions`

Argumento de [`delete()`](./methods.md#deleteoptions). Indique al menos un campo; un objeto vacío no produce cambios.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `bundleId` | `string` | No | Elimina este paquete específico. |
| `keepVersions` | `number` | No | Conserva los N paquetes más recientes y elimina los demás. |
| `olderThan` | `number` | No | Elimina los paquetes con `downloadTime` anterior a este valor en milisegundos Unix. |

## `LatestVersion`

Resultado de [`getLatest()`](./methods.md#getlatest). Salvo `available`, los campos solo se rellenan si existe una actualización.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `available` | `boolean` | Sí | `true` si el servidor tiene una versión más reciente en el canal. |
| `version` | `string` | No | Versión SemVer más reciente. |
| `url` | `string` | No | URL de descarga del paquete. |
| `mandatory` | `boolean` | No | `true` si el servidor la marcó como obligatoria. |
| `notes` | `string` | No | Notas de versión del backend. |
| `size` | `number` | No | Tamaño del paquete en bytes. |
| `checksum` | `string` | No | Suma de comprobación esperada para la siguiente llamada a `downloadUpdate`. |
| `signature` | `string` | No | Firma RSA-SHA256 del paquete. |
| `signatureAlgorithm` | `'RSA-SHA256'` | No | Algoritmo de firma transmitido. |
| `delta` | `DeltaUpdateInfo` | No | Metadatos verificados del parche, si existe uno para el paquete actual. |
| `held` | `boolean` | No | Desde 4.2.0: `true` si el servicio alojado tiene una versión más reciente, pero suspendió la entrega porque la cuenta del desarrollador superó los límites de su plan tras el período de gracia. `available` sigue siendo `false`. |
| `heldMessage` | `string` | No | Desde 4.2.0: motivo de la suspensión, listo para mostrar a sus usuarios. |

## `CheckForUpdateResult`

Resultado de [`checkForUpdate()`](./methods.md#checkforupdate). Incluye `currentVersion` del dispositivo para mostrar «X → Y» sin otra llamada.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `available` | `boolean` | Sí | `true` si el servidor tiene una versión más reciente. |
| `latestVersion` | `string` | No | Versión SemVer del servidor. |
| `currentVersion` | `string` | Sí | Versión SemVer activa en el dispositivo. |
| `url` | `string` | No | URL del paquete. |
| `mandatory` | `boolean` | No | Marca de obligatoriedad enviada por el servidor. |
| `notes` | `string` | No | Notas de versión. |
| `size` | `number` | No | Tamaño en bytes. |
| `checksum` | `string` | No | Suma de comprobación esperada. |
| `signature` | `string` | No | Firma esperada, cuando el paquete está firmado. |
| `signatureAlgorithm` | `'RSA-SHA256'` | No | Algoritmo de firma transmitido. |
| `delta` | `DeltaUpdateInfo` | No | Metadatos del parche: versión de origen, URL, tamaño y sumas de comprobación. |
| `held` | `boolean` | No | Desde 4.2.0: existe una versión más reciente (`latestVersion`), pero un bloqueo de facturación de la cuenta del desarrollador suspende la entrega; no se descarga nada. |
| `heldMessage` | `string` | No | Desde 4.2.0: motivo enviado con `held`. |

### `DeltaUpdateInfo`

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `format` | `'NUDELTA/1'` | Sí | Identificador del formato de parche. |
| `fromVersion` | `string` | Sí | Versión del paquete activo a la que se aplica el parche. |
| `patchUrl` | `string` | Sí | URL HTTPS firmada y de corta duración para el parche. |
| `patchSize` | `number` | Sí | Tamaño del parche en bytes. |
| `patchChecksum` | `string` | Sí | Suma SHA-256 del documento de parche. |
| `targetChecksum` | `string` | Sí | Suma SHA-256 que debe tener el ZIP reconstruido. |

## `ValidateOptions`

Argumento de [`validateUpdate()`](./methods.md#validateupdateoptions). Permite volver a verificar el paquete almacenado entre la descarga y la aplicación.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `bundlePath` | `string` | Sí | Ruta del paquete, normalmente `BundleInfo.path`. |
| `checksum` | `string` | Sí | Suma de comprobación esperada. |
| `signature` | `string` | No | Firma esperada si `requireSignature: true`. |
| `maxSize` | `number` | No | Rechaza el paquete si supera este tamaño en bytes. |

## `ValidationResult`

Resultado de [`validateUpdate()`](./methods.md#validateupdateoptions). `details` distingue los fallos de cada comprobación, por ejemplo una suma válida y una firma fallida.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `isValid` | `boolean` | Sí | `true` solo si pasaron todas las comprobaciones solicitadas. |
| `error` | `string` | No | Resumen legible del fallo cuando `isValid` es `false`. |
| `details.checksumValid` | `boolean` | No | Resultado de la suma de comprobación. |
| `details.signatureValid` | `boolean` | No | Resultado de la firma. |
| `details.sizeValid` | `boolean` | No | Resultado del tamaño. |
| `details.versionValid` | `boolean` | No | Resultado de la versión. |

<div className="nu-author-card">
Definiciones de tipos verificadas con <code>src/definitions.ts</code> del repositorio del plugin el <strong>2026-05-10</strong>. Documentación del equipo de Native Update.
</div>
