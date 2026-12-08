---
sidebar_position: 5
title: App Update — Configuración
description: Cómo llegan los ajustes de App Update a Android, iOS y la web en v5.
keywords: [AppUpdateConfig, native-update config, appStoreId, packageName, in-app update config]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# App Update — Configuración

`AppUpdateConfig` es la sección `appUpdate` de `UpdateConfig`. Pase ese objeto a `NativeUpdate.configure()` **antes** de llamar a otro método del SDK. Los puentes nativos de Android e iOS reciben la sección anidada. La implementación web la convierte en un objeto de inicialización plano y conserva solo `appStoreId` y `packageName`.

```typescript
import { NativeUpdate } from 'native-update';

await NativeUpdate.configure({
  appUpdate: {
    appStoreId: '1234567890',
    packageName: 'com.example.app',
  },
});
```

`NativeUpdate.initialize()` acepta otro tipo, `PluginInitConfig`, con `appStoreId` y `packageName` en el nivel superior. Ese tipo no admite una sección `appUpdate`. En las plataformas nativas, el subplugin App Update se configura únicamente mediante la sección anidada pasada a `configure()`; no suponga que los identificadores planos cambian el comportamiento de la tienda. Para volver a configurar después de inicializar, debe llamar a `reset()`.

## Función de cada campo

| Campo | Android | iOS | Web |
|---|---|---|---|
| `appStoreId` | No afecta a la comprobación de actualización integrada de Play. | Para abrir la tienda, el código nativo lee `AppStoreId` de Info.plist o un `openAppStore({ appId })` explícito; allí no lee el campo anidado. La comprobación de versión busca el identificador de paquete instalado. | `configure()` lo pasa a la inicialización plana; el gestor web actual no lo usa para comprobar versiones. |
| `packageName` | El abridor nativo de tienda usa por defecto el paquete instalado y acepta `openAppStore({ appId })`; Play comprueba la aplicación instalada. | No tiene efecto. | `configure()` lo pasa a la inicialización plana; el gestor web actual no lo usa para comprobar versiones. |
| `minimumVersion` | La comprobación de Play no lo usa. | Si la versión instalada es inferior, `getAppUpdateInfo()` informa prioridad 5. No hace disponible una versión ausente de App Store. | `configure()` no lo pasa. |
| `updatePriority` | Play determina la prioridad; este campo no se usa. | No se usa; la prioridad 5 puede proceder de `minimumVersion`. | `configure()` no lo pasa. |
| `storeUrl.ios` | No se usa. | El abridor nativo puede extraer un ID de App Store de esta URL. | `configure()` no lo pasa. |
| `storeUrl.android` | El abridor nativo no lo usa. | No se usa. | `configure()` no lo pasa. |
| `checkOnAppStart` | No implementa una comprobación automática. | No implementa una comprobación automática. | `configure()` no lo pasa. |
| `allowDowngrade` | La comprobación de Play no lo usa. | La consulta de App Store no lo usa. | `configure()` no lo pasa. |

El puente Android guarda la configuración anidada, pero Google Play decide si existe una actualización y qué flujos y prioridades permite. El puente iOS consulta el catálogo de Apple con el identificador de paquete instalado.

## Aplique la política de versiones en su aplicación

Llame explícitamente a `getAppUpdateInfo()` al iniciar o reanudar. Si su producto exige un binario nuevo, aplique esa regla en la aplicación y ofrezca `performImmediateUpdate()` cuando Play lo permita, o `openAppStore({ appId })` con el destino correcto. Estos campos no crean por sí solos un bloqueo de actualización obligatoria.

Consulte los [métodos de App Update](./methods.md) y las [estrategias de actualización](../../../concepts/update-strategies-compared.md).

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
