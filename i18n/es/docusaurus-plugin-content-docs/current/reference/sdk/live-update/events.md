---
sidebar_position: 5
title: Live Update — Eventos
description: Referencia de downloadProgress y updateStateChanged, con sus datos, momentos de emisión y limpieza de listeners.
keywords: [native-update events, downloadProgress, updateStateChanged, native-update addListener]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — Eventos

Dos eventos describen el progreso de Live Update. Suscríbase con `addListener()` y llame a `remove()` en el objeto devuelto cuando ya no necesite escuchar, por ejemplo, al desmontar un componente.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  DownloadProgressEvent,
  UpdateStateChangedEvent,
  PluginListenerHandle,
} from 'native-update';
```

## `downloadProgress`

Se emite repetidamente mientras se descarga un bundle. La frecuencia depende de la plataforma; suele ser cada 100 ms o cada 1 % de avance, lo que sea menos frecuente. Puede conectarlo directamente a una barra de progreso.

### Datos del evento

```typescript
interface DownloadProgressEvent {
  percent: number;          // 0–100
  bytesDownloaded: number;  // bytes received so far
  totalBytes: number;       // total bundle size in bytes
  bundleId: string;         // identifies the bundle being downloaded
}
```

| Campo | Tipo | Significado |
|---|---|---|
| `percent` | `number` | `bytesDownloaded / totalBytes * 100`. |
| `bytesDownloaded` | `number` | Bytes recibidos hasta ese momento. |
| `totalBytes` | `number` | Tamaño total en bytes; aparece cuando llegan las cabeceras de respuesta. |
| `bundleId` | `string` | Identificador estable del bundle; permite distinguir descargas simultáneas. |

Se emite en cada avance de `download()` o `downloadUpdate()`. El último evento del bundle tiene `percent === 100`. La siguiente señal de que puede usarse es `updateStateChanged` con `status: READY`.

```typescript
const handle: PluginListenerHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId, bytesDownloaded, totalBytes }: DownloadProgressEvent) => {
    setDownloadPercent(percent);
    setDownloadBundleId(bundleId);
    if (percent === 100) {
      console.log(`[native-update] ${bundleId} download complete (${totalBytes} B)`);
    }
  },
);

await handle.remove();
```

## `updateStateChanged`

Se emite cuando cambia el [`BundleStatus`](./enums.md#bundlestatus). Es la señal principal para saber si un nuevo bundle quedó activo.

```typescript
interface UpdateStateChangedEvent {
  status: BundleStatus;  // PENDING | DOWNLOADING | READY | ACTIVE | FAILED
  bundleId: string;
  version: string;
}
```

| Campo | Tipo | Significado |
|---|---|---|
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | Estado nuevo. |
| `bundleId` | `string` | Identificador del bundle. |
| `version` | `string` | Versión semántica del bundle. |

La secuencia habitual es `PENDING → DOWNLOADING → READY → ACTIVE`. Una verificación fallida o descarga cancelada pasa a `FAILED`.

| Transición | Causa |
|---|---|
| `→ PENDING` | El servidor ofreció una versión; aún no empezó la descarga. |
| `→ DOWNLOADING` | Empezó `download()` o `downloadUpdate()`. |
| `→ READY` | El bundle se descargó **y verificó**. |
| `→ ACTIVE` | Se llamó a `applyUpdate()` o un bundle preparado con `set()` pasó a estar activo al iniciar. |
| `→ FAILED` | Falló la verificación, se canceló la descarga o hubo rollback automático por no llamar a `notifyAppReady()` en el inicio anterior. |

Ejemplo de interfaz que pide reiniciar después de completar la descarga:

```typescript
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }: UpdateStateChangedEvent) => {
    if (status === 'READY') {
      showSnackbar(`Update ${version} is ready — restart to apply.`);
    }
    if (status === 'FAILED') {
      reportToSentry(new Error(`Bundle ${version} failed`));
    }
  },
);
```

## Limpieza

Llame a `await handle.remove()` cuando ya no necesite el listener. Para quitar **todos** los listeners de **todos** los eventos del plugin, por ejemplo, al cerrar sesión o al terminar pruebas, use `await NativeUpdate.removeAllListeners()`.

Evite tres errores: olvidar `remove()` al desmontar un componente React y acumular suscripciones; actualizar el estado de un componente ya desmontado; y suscribirse **después** de empezar la descarga, perdiendo el primer evento. Registre los listeners antes de `download()` o `downloadUpdate()`.

---

<div className="nu-author-card">
Referencia de eventos comprobada con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-05-10</strong>. Documentación del equipo de Native Update.
</div>
