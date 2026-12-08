---
sidebar_position: 2
title: Live Update — Métodos
description: Referencia de los métodos de la API Live Update de native-update, sus parámetros, resultados y errores.
keywords: [métodos de native-update, API Live Update, native-update sync, native-update download, native-update applyUpdate]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — Métodos

Esta referencia agrupa los métodos públicos de Live Update. Las firmas proceden de `src/definitions.ts` del repositorio del plugin y se mantienen alineadas con el paquete `native-update` publicado en npm. Todos devuelven `Promise<T>`. Inspeccione el rechazo antes de leer un código de error: los rechazos del puente nativo y los errores web pueden diferir. Consulte [Seguridad — Códigos de error](../security/error-codes.md).

```typescript
import { NativeUpdate } from 'native-update';
```

## Sincronización y comprobación

### `sync(options?)`

```typescript
sync(options?: SyncOptions): Promise<SyncResult>
```

Comprueba si hay un paquete más reciente en el canal configurado. En Android e iOS, devuelve el resultado **sin descargar ni aplicar** el paquete. En la web comprueba si hay una actualización del service worker en espera. Para un flujo OTA coherente entre plataformas, use `checkForUpdate()`, `downloadUpdate()` y después `applyUpdate()` cuando la persona espere que la aplicación se recargue.

| Parámetro | Tipo | Valor predeterminado | Descripción |
|---|---|---|---|
| `options.channel` | `string` | Canal configurado | Sustituye el canal solo para esta llamada; no se guarda. |
| `options.updateMode` | [`UpdateMode`](./enums.md#updatemode) | `updateStrategy` configurado | Se acepta por compatibilidad; `sync()` no aplica un paquete en Android ni iOS. |

**Resultado:** [`SyncResult`](./types.md#syncresult). En Android e iOS, `UP_TO_DATE`, `UPDATE_AVAILABLE` o `ERROR`. `UPDATE_AVAILABLE` no significa que la actualización esté instalada. **Errores habituales:** `NETWORK_ERROR`, `SERVER_ERROR`, `TIMEOUT_ERROR`. Un fallo de verificación se comunica mediante `SyncResult` con `status: ERROR`.

```typescript
const result = await NativeUpdate.sync();
if (result.status === 'UPDATE_AVAILABLE') {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

### `getLatest()`

```typescript
getLatest(): Promise<LatestVersion>
```

Consulta los metadatos del paquete más reciente del canal configurado **sin descargarlo**. Devuelve [`LatestVersion`](./types.md#latestversion): `available`, `version`, `url`, `mandatory`, `notes`, `size`, `checksum`, `signature`, `signatureAlgorithm` y, si existe, `delta`.

```typescript
const latest = await NativeUpdate.getLatest();
if (latest.available) {
  // Muestre que hay una nueva versión; descárguela manualmente si necesita más control.
}
```

### `checkForUpdate()`

```typescript
checkForUpdate(): Promise<CheckForUpdateResult>
```

Envuelve `getLatest()` y añade la versión **actual** del dispositivo. Puede mostrar «1.0.3 → 1.0.5» sin una segunda llamada. Devuelve [`CheckForUpdateResult`](./types.md#checkforupdateresult).

```typescript
const check = await NativeUpdate.checkForUpdate();
if (check.available) {
  console.log(`${check.currentVersion} → ${check.latestVersion}`);
}
```

## Descarga

### `download(options)`

```typescript
download(options: DownloadOptions): Promise<BundleInfo>
```

Descarga de bajo nivel para una fuente externa, como una CDN. Usted proporciona URL, versión, suma de comprobación y, cuando corresponda, firma. El plugin las verifica y guarda el paquete en estado `READY`, sin pasar por `getLatest()`.

| Parámetro | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `options.url` | `string` | Sí | URL HTTPS del paquete. |
| `options.version` | `string` | Sí | Versión SemVer que identifica el paquete. |
| `options.checksum` | `string` | Sí | Resumen hexadecimal según el `checksumAlgorithm` configurado. |
| `options.signature` | `string` | Si `requireSignature: true` | Firma Base64 de los bytes del paquete firmado. |
| `options.signatureAlgorithm` | `'RSA-SHA256'` | No | Identificador explícito del algoritmo; no se acepta otro valor. |
| `options.delta` | `DeltaUpdateInfo` | No | Metadatos verificados del parche; si falla, se usa `options.url`. |
| `options.maxRetries` | `number` | No | Sustituye el número de reintentos. |
| `options.timeout` | `number` | No | Sustituye el tiempo de espera en ms. |

**Resultado:** [`BundleInfo`](./types.md#bundleinfo). **Puede rechazar con:** `NETWORK_ERROR`, `DOWNLOAD_ERROR`, `CHECKSUM_ERROR`, `SIGNATURE_ERROR`, `STORAGE_ERROR`, `SIZE_LIMIT_EXCEEDED` o `INSECURE_URL`.

### `downloadUpdate(options?)`

```typescript
downloadUpdate(options?: DownloadUpdateOptions): Promise<BundleInfo>
```

Sin argumentos, consulta y descarga la versión más reciente del canal configurado. Con argumentos, usa la versión, URL y suma que usted indique.

| Parámetro | Tipo | Descripción |
|---|---|---|
| `options.version` | `string` | Versión específica; de forma predeterminada, la más reciente. |
| `options.url` | `string` | Sustituye la URL; pocas veces es necesario. |
| `options.checksum` | `string` | Obligatorio si se sustituye `url`. |
| `options.signature` | `string` | Obligatoria si `requireSignature: true`. |
| `options.onProgress` | `(event: DownloadProgressEvent) => void` | Función de progreso limitada a esta llamada; equivale al evento `downloadProgress`. |

**Resultado:** [`BundleInfo`](./types.md#bundleinfo).

```typescript
const bundle = await NativeUpdate.downloadUpdate({
  onProgress: ({ percent }) => setDownloadPercent(percent),
});
```

### `cancelDownload(bundleId)`

```typescript
cancelDownload(bundleId: string): Promise<void>
```

Cancela la descarga activa identificada por `bundleId`. El estado del paquete cambia a `FAILED` y se eliminan los bytes descargados parcialmente.

### `cancelAllDownloads()`

```typescript
cancelAllDownloads(): Promise<void>
```

Cancela todas las descargas activas. Puede usarlo al reanudar la aplicación si no desea continuar descargas en una red de uso medido.

### `isDownloading(bundleId)`

```typescript
isDownloading(bundleId: string): Promise<boolean>
```

Devuelve `true` si ese paquete se está descargando. No hace una petición de red.

### `getActiveDownloadCount()`

```typescript
getActiveDownloadCount(): Promise<number>
```

Devuelve el número de descargas activas. Permite evitar otra descarga hasta que termine la actual.

## Aplicación y reversión

### `set(bundle)`

```typescript
set(bundle: SetBundleOptions): Promise<void>
// SetBundleOptions = BundleInfo & { applyOn?: 'now' | 'next-start' }
```

Activa un paquete descargado y verificado. `applyOn: 'now'`, el valor predeterminado, cambia inmediatamente la vista web y recarga la tarea en curso. `applyOn: 'next-start'` (desde 4.4.5) lo prepara sin afectar a la aplicación abierta: se carga en el siguiente inicio en frío y `notifyAppReady()` lo confirma. Dos inicios sin confirmación provocan una reversión.

```typescript
const bundle = await NativeUpdate.downloadUpdate();
await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
```

El comportamiento está comprobado en Android. En iOS, `next-start` deja intacta la aplicación abierta; la restauración del paquete en un inicio en frío aún se está verificando en un dispositivo.

### `reload()`

```typescript
reload(): Promise<void>
```

Recarga la vista web. Junto con `set()`, o después de `applyUpdate()`, muestra el paquete nuevo.

### `applyUpdate(bundleId?)`

```typescript
applyUpdate(bundleId?: string): Promise<void>
```

Sin argumento, aplica el paquete `READY` descargado más recientemente. Con `bundleId`, aplica ese paquete. Internamente llama a `set()` y luego a `reload()` según la estrategia activa.

```typescript
await NativeUpdate.applyUpdate(); // Reinicia ahora con el último paquete READY.
```

### `reset()`

```typescript
reset(): Promise<void>
```

Vuelve al paquete incluido en el binario de App Store o Play Store. Úselo para revertir un paquete defectuoso; en producción, un fallo de `notifyAppReady()` en el paquete nuevo suele activar esta reversión automáticamente.

### `notifyAppReady()`

```typescript
notifyAppReady(): Promise<void>
```

Llámelo después del primer renderizado útil de la aplicación, una vez resuelta la ruta y cerrada la pantalla de inicio. Confirma que el paquete arrancó correctamente. Dos inicios en frío sin confirmación pueden revertir al paquete verificado anterior. Es idempotente: puede llamarlo en cada inicio.

```typescript
useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## Inspección

### `current()`

```typescript
current(): Promise<BundleInfo>
```

Devuelve el [`BundleInfo`](./types.md#bundleinfo) activo. El paquete original incluido en el binario tiene `bundleId: 'default'` y una `version` que coincide con la versión web incluida en la aplicación.

### `list()`

```typescript
list(): Promise<BundleInfo[]>
```

Devuelve todos los paquetes almacenados: activos, preparados, en descarga o fallidos. Sirve para la limpieza o para una pantalla de depuración de versiones descargadas.

## Configuración

### `setChannel(channel)` {#setchannel}

```typescript
setChannel(channel: string): Promise<void>
```

Cambia de forma persistente el canal de `sync()` y `getLatest()`. Valores habituales: `production`, `staging`, `beta`. La siguiente sincronización consulta el canal nuevo.

```typescript
await NativeUpdate.setChannel('beta');
```

### `setUpdateUrl(url)` {#setupdateurl}

```typescript
setUpdateUrl(url: string): Promise<void>
```

Método obsoleto sin efecto, conservado para compatibilidad del código fuente. El origen de las actualizaciones queda bloqueado tras la inicialización para impedir que una WebView comprometida redirija las descargas. Llame a `reset()` y después a `initialize()` con el nuevo `serverUrl` HTTPS.

## Mantenimiento

### `validateUpdate(options)`

```typescript
validateUpdate(options: ValidateOptions): Promise<ValidationResult>
```

Vuelve a verificar un paquete almacenado. Resulta útil para detectar cambios en el archivo entre la descarga y la aplicación, especialmente en dispositivos con jailbreak o root, donde el aislamiento puede ser menos estricto.

| Parámetro | Tipo | Descripción |
|---|---|---|
| `options.bundlePath` | `string` | Ruta del paquete. |
| `options.checksum` | `string` | Suma esperada. |
| `options.signature` | `string` | Firma opcional. |
| `options.maxSize` | `number` | Tamaño máximo opcional. |

Devuelve [`ValidationResult`](./types.md#validationresult), con resultados separados para `checksumValid`, `signatureValid`, `sizeValid` y `versionValid`.

### `delete(options)`

```typescript
delete(options: DeleteOptions): Promise<void>
```

Elimina paquetes almacenados para recuperar espacio.

| Parámetro | Tipo | Descripción |
|---|---|---|
| `options.bundleId` | `string` | Paquete específico. |
| `options.keepVersions` | `number` | Conserva los N más recientes. |
| `options.olderThan` | `number` | Elimina paquetes anteriores a este tiempo Unix, en ms. |

```typescript
await NativeUpdate.delete({ keepVersions: 3 });
```

## Códigos de error frecuentes

Proceden de `UpdateErrorCode`. La lista completa está en [Enumeraciones](./enums.md#updateerrorcode).

| Código | Cuándo aparece | Qué hacer |
|---|---|---|
| `NETWORK_ERROR` | `serverUrl` inaccesible, sin conexión o portal cautivo. | Reintente con espera progresiva; permita continuar sin actualizar. |
| `SERVER_ERROR` | Respuesta 5xx del servidor. | Reintente y avise si persiste. |
| `TIMEOUT_ERROR` | Se agotó el tiempo de descarga. | Revise servidor y red; aumente `timeout` si el paquete grande lo justifica. |
| `CHECKSUM_ERROR` / `VERIFICATION_ERROR` | Sumas distintas. | Firme y suba de nuevo mediante la CLI; notifíquelo a la supervisión. |
| `SIGNATURE_ERROR` | La clave pública no verifica la firma. | Compruebe que la [clave configurada](./config.md) corresponda a la privada usada por `bundle sign`. |
| `INSECURE_URL` | URL HTTP del paquete o parche. | Use HTTPS; iOS también la bloquearía. |
| `SIZE_LIMIT_EXCEEDED` | Se superó `maxBundleSize` o el límite de la plataforma. | Reduzca el paquete; v5 usa automáticamente un delta verificado más pequeño cuando existe. |
| `STORAGE_ERROR` | Error de escritura: disco lleno o permisos. | Libere espacio con `delete()` y muestre un mensaje de almacenamiento insuficiente. |

<div className="nu-author-card">
Referencia del equipo de Native Update. Firmas verificadas con <code>src/definitions.ts</code> del repositorio del plugin el <strong>2026-05-10</strong>.
</div>
