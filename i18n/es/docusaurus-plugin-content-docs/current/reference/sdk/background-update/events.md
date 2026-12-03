---
sidebar_position: 4
title: "Background Update: eventos"
description: "Eventos emitidos al terminar una consulta programada o al mostrar o usar un aviso de actualización."
keywords: [backgroundUpdateProgress, backgroundUpdateNotification, eventos native-update]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Background Update: eventos

Los trabajadores nativos de segundo plano comprueban si hay actualizaciones disponibles. No descargan, preparan ni aplican paquetes de Live Update. Estos eventos son observaciones del código nativo; un listener JavaScript solo está disponible mientras se ejecutan el WebView y su puente. Un trabajador puede ejecutarse con la aplicación cerrada. Por tanto, **no use un listener como único registro de una consulta en segundo plano**. Vuelve a comprobar la disponibilidad cuando se abra la aplicación.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  BackgroundUpdateProgressEvent,
  BackgroundUpdateNotificationEvent,
} from 'native-update';
```

## `backgroundUpdateProgress`

El tipo incluye los estados `checking`, `downloading` e `installing`, pero los trabajadores actuales de Android e iOS solo emiten el estado final `completed` o `failed`. Envían `percent: 100` con ese evento; no es el progreso de una descarga.

```typescript
interface BackgroundUpdateProgressEvent {
  type: BackgroundUpdateType;
  status: 'checking' | 'downloading' | 'installing' | 'completed' | 'failed';
  percent?: number;
  error?: UpdateError;
}
```

Suscríbete mientras se ejecute la aplicación si necesita diagnósticos:

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateProgress',
  ({ type, status }: BackgroundUpdateProgressEvent) => {
    if (status === 'failed') {
      showBackgroundCheckFailure(type);
    }
  },
);

// Elimina el listener cuando termine el componente que lo registró.
await handle.remove();
```

El trabajador puede ejecutarse sin un WebView montado. Un listener registrado durante una sesión anterior no se recrea dentro de una aplicación cerrada. Para obtener un resultado inmediato en primer plano, usa `checkForUpdate()`; para el trabajo programado, usa el aviso nativo y consulta el estado cuando se reanude la aplicación.

## `backgroundUpdateNotification`

El gestor de avisos nativo emite `shown` cuando publica un aviso de actualización disponible. Una acción del aviso puede emitir `tapped` o `dismissed` mientras el puente de la aplicación esté activo. El evento no significa que se haya descargado un paquete.

```typescript
interface BackgroundUpdateNotificationEvent {
  type: BackgroundUpdateType;
  updateAvailable: boolean;
  version?: string;
  action?: 'shown' | 'tapped' | 'dismissed';
}
```

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateNotification',
  ({ action, updateAvailable }: BackgroundUpdateNotificationEvent) => {
    if (action === 'tapped' && updateAvailable) {
      openUpdateScreen();
    }
  },
);
```

En esa pantalla, vuelve a comprobar la disponibilidad y ejecuta el flujo explícito de descarga y aplicación en primer plano. `applyUpdate()` requiere un paquete descargado y seleccionado; llamarlo sin paquete tras una consulta en segundo plano no constituye una instalación válida. El sistema operativo puede entregar un aviso sin enviar un evento a un WebView cerrado. Gestiona la apertura y la reanudación de la aplicación independientemente del listener.

<div className="nu-author-card">
Las formas de los eventos se definen en <code>src/definitions.ts</code>; el comportamiento nativo se comprobó en los trabajadores de Android e iOS el <strong>2026-12-02</strong>.
</div>
