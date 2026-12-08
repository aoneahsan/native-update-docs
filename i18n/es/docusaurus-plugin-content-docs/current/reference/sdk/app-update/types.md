---
sidebar_position: 3
title: App Update — Tipos
description: Referencia de tipos TypeScript de la API App Update de native-update, con los campos de AppUpdateInfo y OpenAppStoreOptions y ejemplos.
keywords: [AppUpdateInfo, OpenAppStoreOptions, tipos native-update, actualización en la aplicación]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# App Update — Tipos

Dos interfaces TypeScript definen la API App Update. Ambas se exportan desde la raíz del paquete:

```typescript
import type { AppUpdateInfo, OpenAppStoreOptions } from 'native-update';
```

---

## `AppUpdateInfo` {#appupdateinfo}

Resultado de [`getAppUpdateInfo()`](./methods.md#getappupdateinfo). La mayoría de los campos son opcionales porque las API de Google Play y de consulta de App Store solo los rellenan en determinadas condiciones.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `updateAvailable` | `boolean` | sí | `true` si hay una versión más reciente del binario en la tienda. |
| `currentVersion` | `string` | sí | Versión del binario instalado que comunica la plataforma. |
| `availableVersion` | `string` | no | Android informa el **código** de versión disponible en Play como texto; iOS informa la cadena de versión de App Store cuando está disponible. |
| `updatePriority` | `number` | no | Android informa la prioridad de Play de 0 a 5. iOS puede informar 5 si la versión instalada está por debajo de un `minimumVersion` anidado; en otro caso omite el campo. Consulte [configuración](./config.md). |
| `immediateUpdateAllowed` | `boolean` | no | En Android, indica si se permite `performImmediateUpdate()`. Es `false` en iOS y la web. |
| `flexibleUpdateAllowed` | `boolean` | no | En Android, indica si se permite `startFlexibleUpdate()`. Es `false` en iOS y la web. |
| `clientVersionStalenessDays` | `number` | no | Días desde que la versión instalada dejó de ser la más reciente. |
| `installStatus` | [`InstallStatus`](./events.md#installstatus) | no | Estado de una actualización flexible en curso. |
| `bytesDownloaded` | `number` | no | Bytes descargados hasta el momento en una actualización flexible. |
| `totalBytesToDownload` | `number` | no | Tamaño total de esa descarga. |

```typescript
const info: AppUpdateInfo = await NativeUpdate.getAppUpdateInfo();
// {
//   updateAvailable: true,
//   currentVersion: '1.2.3',
//   availableVersion: '1.2.4',
//   updatePriority: 4,
//   immediateUpdateAllowed: true,
//   flexibleUpdateAllowed: true,
//   clientVersionStalenessDays: 12,
//   installStatus: undefined,
//   bytesDownloaded: 0,
//   totalBytesToDownload: 0
// }
```

### Elegir el flujo

Este ejemplo usa `AppUpdateInfo` para elegir la interfaz adecuada:

```typescript
function chooseFlow(info: AppUpdateInfo, platform: 'ios' | 'android' | 'web') {
  if (!info.updateAvailable) return 'none';
  if (platform !== 'android') return 'open-store';
  const priority = info.updatePriority ?? 0;
  if (priority >= 5 && info.immediateUpdateAllowed) return 'immediate';
  if (priority >= 3 && info.flexibleUpdateAllowed) return 'flexible-modal';
  if (priority >= 1 && info.flexibleUpdateAllowed) return 'flexible-banner';
  return 'open-store';
}
```

---

## `OpenAppStoreOptions`

Argumento opcional de [`openAppStore()`](./methods.md#openappstore). Permite indicar el destino de la tienda, por ejemplo la ficha de otra aplicación. Los valores predeterminados nativos y la configuración varían según la plataforma; consulte [configuración](./config.md).

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `appId` | `string` | no | En iOS, el ID numérico de App Store, como `'1234567890'`. En Android, el nombre de paquete, como `'com.yourcompany.yourapp'`. |

```typescript
const opts: OpenAppStoreOptions = { appId: '1234567890' };
await NativeUpdate.openAppStore(opts);
```

Si Android e iOS necesitan ID distintos, pase el `appId` apropiado para cada plataforma. Android puede omitirlo al abrir la ficha Play de la aplicación instalada. iOS también puede leer `AppStoreId` de Info.plist o extraer el ID de un `storeUrl.ios` configurado.

---

<div className="nu-author-card">
Definiciones de tipos contrastadas con <code>src/definitions.ts</code> del repositorio del plugin. Documentación del equipo de Native Update.
</div>
