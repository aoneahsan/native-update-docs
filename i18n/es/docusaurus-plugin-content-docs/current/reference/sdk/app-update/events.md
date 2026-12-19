---
sidebar_position: 4
title: App Update — Eventos
description: Referencia de siete eventos de actualización de Play, sus datos y los valores de InstallStatus.
keywords: [appUpdateStateChanged, appUpdateProgress, appUpdateReady, appUpdateFailed, InstallStatus, native-update events]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — Eventos

Siete eventos describen el ciclo de App Update en **Android**, donde Play Core gestiona la instalación. En iOS y web, la función consiste en consultar con `getAppUpdateInfo()` y abrir la tienda con `openAppStore()`; estos eventos no se emiten allí. Registre un listener con `addListener()` y quítelo mediante `remove()` al terminar.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  AppUpdateStateChangedEvent,
  AppUpdateProgressEvent,
  AppUpdateAvailableEvent,
  AppUpdateReadyEvent,
  AppUpdateFailedEvent,
  AppUpdateNotificationClickedEvent,
  AppUpdateInstallClickedEvent,
  PluginListenerHandle,
} from 'native-update';
```

## `appUpdateStateChanged`

Se emite al cambiar el estado de instalación de una actualización flexible.

```typescript
interface AppUpdateStateChangedEvent {
  status: InstallStatus;
  installErrorCode?: number;
}
```

`status` es el estado nuevo. Si vale `FAILED`, `installErrorCode` contiene el número original de Play Core; consulte la [referencia de Google](https://developer.android.com/reference/com/google/android/play/core/install/model/InstallErrorCode).

```typescript
const handle = await NativeUpdate.addListener(
  'appUpdateStateChanged',
  ({ status, installErrorCode }: AppUpdateStateChangedEvent) => {
    if (status === 'FAILED') {
      reportToSentry(`Update install failed (code ${installErrorCode})`);
    }
  },
);
```

### `InstallStatus` {#installstatus}

| Miembro | Valor transmitido | Significado |
|---|---|---|
| `UNKNOWN` | `'UNKNOWN'` | Estado inicial; no hay flujo activo. |
| `PENDING` | `'PENDING'` | Se aceptó el aviso, pero no comenzó la descarga. |
| `DOWNLOADING` | `'DOWNLOADING'` | Play está descargando. |
| `DOWNLOADED` | `'DOWNLOADED'` | La descarga terminó; aún no comenzó la instalación. |
| `INSTALLING` | `'INSTALLING'` | Play instala el APK. |
| `INSTALLED` | `'INSTALLED'` | Terminó; la aplicación se abrirá de nuevo. |
| `FAILED` | `'FAILED'` | Falló la descarga o instalación. |
| `CANCELED` | `'CANCELED'` | La persona canceló el flujo. |

## `appUpdateProgress`

Se emite durante una descarga flexible.

```typescript
interface AppUpdateProgressEvent {
  percent: number;
  bytesDownloaded: number;
  totalBytes: number;
}
```

`percent` va de 0 a 100; `bytesDownloaded` son los bytes recibidos y `totalBytes`, el tamaño del APK. Play suele emitir entre 10 y 20 eventos por descarga, por lo que puede conectarlos directamente a la barra de progreso.

## `appUpdateAvailable`

Se emite cuando `getAppUpdateInfo()` encuentra otra versión. Permite reaccionar mediante un listener en lugar de repetir consultas.

```typescript
interface AppUpdateAvailableEvent {
  currentVersion: string;
  availableVersion: string;
  updatePriority: number;
  updateSize?: number;
  releaseNotes?: string[];
  storeUrl?: string;
}
```

`currentVersion` identifica el binario instalado; `availableVersion`, el nuevo. `updatePriority` es la prioridad de Play entre 0 y 5; `updateSize` expresa bytes cuando Play los proporciona. `releaseNotes` son las notas localizadas de la ficha y `storeUrl`, un enlace directo a la tienda.

## `appUpdateReady`

Se emite cuando una actualización flexible terminó de descargarse y puede aplicarse con `completeFlexibleUpdate()`.

```typescript
interface AppUpdateReadyEvent {
  message: string;
}
```

`message` es un texto legible, localizado por el SDK, que puede mostrar en un aviso:

```typescript
await NativeUpdate.addListener('appUpdateReady', ({ message }: AppUpdateReadyEvent) => {
  showSnackbar(message, {
    action: { label: 'Reiniciar', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

## `appUpdateFailed`

Se emite si falla una actualización inmediata o flexible:

```typescript
interface AppUpdateFailedEvent {
  error: string;
  code: string;
}
```

`error` resume el fallo para personas; `code` es un valor estable de `UpdateErrorCode` para el programa.

## `appUpdateNotificationClicked`

Se emite cuando se pulsa una notificación del sistema publicada por el SDK. Solo corresponde si activó [Background Update](../background-update/overview.md) y sus avisos. No contiene datos: el evento es la señal.

## `appUpdateInstallClicked`

Se emite al pulsar «Instalar» o «Reiniciar» en una notificación que anunció `appUpdateReady`. Tampoco contiene datos. Normalmente el listener llama a `NativeUpdate.completeFlexibleUpdate()`.

## Limpieza

Llame a `await handle.remove()` para quitar un listener. `await NativeUpdate.removeAllListeners()` quita **todos** los listeners de todos los tipos del plugin.

---

<div className="nu-author-card">
Referencia comprobada con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-05-10</strong>. Documentación del equipo de Native Update.
</div>

```typescript
await handle.remove();
// o, para quitar todos los listeners del plugin:
await NativeUpdate.removeAllListeners();
```
