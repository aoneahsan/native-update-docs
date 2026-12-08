---
sidebar_position: 3
title: Background Update — Configuración
description: Referencia de BackgroundUpdateConfig y NotificationPreferences para consultas programadas y avisos de actualizaciones.
keywords: [BackgroundUpdateConfig, NotificationPreferences, BackgroundUpdateType, NotificationPriority, taskIdentifier, requireWifi]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — Configuración

Pase `BackgroundUpdateConfig` a [`enableBackgroundUpdates()`](./methods.md#enablebackgroundupdates). `NotificationPreferences` determina qué notificación se publica cuando una consulta encuentra una actualización disponible.

```typescript
import type {
  BackgroundUpdateConfig,
  NotificationPreferences,
} from 'native-update';
import { BackgroundUpdateType, NotificationPriority } from 'native-update';
```

## `BackgroundUpdateConfig`

```typescript
interface BackgroundUpdateConfig {
  enabled: boolean;
  checkInterval: number;
  updateTypes: BackgroundUpdateType[];
  autoInstall?: boolean;
  notificationPreferences?: NotificationPreferences;
  respectBatteryOptimization?: boolean;
  allowMeteredConnection?: boolean;
  minimumBatteryLevel?: number;
  requireWifi?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  taskIdentifier?: string;
}
```

### Campos

| Campo | Tipo | Obligatorio | Predeterminado | Comportamiento real |
|---|---|---|---|---|
| `enabled` | `boolean` | Sí | Ninguno | Interruptor general. `false` registra la configuración sin activar la tarea; sirve para habilitarla gradualmente mediante un indicador de función. |
| `checkInterval` | `number`, **milisegundos** | Sí | Ninguno | Intervalo solicitado, no garantizado. Android eleva en silencio valores menores de 15 minutos; iOS puede ampliar cualquier intervalo. |
| `updateTypes` | [`BackgroundUpdateType[]`](#backgroundupdatetype) | Sí | Ninguno | Funciones que se consultan. Requiere al menos una entrada. |
| `autoInstall` | `boolean` | No | `false` | Se acepta, pero los workers actuales de Android e iOS **solo consultan**. No descargan ni preparan bundles aunque sea `true`; su aplicación debe descargarlos y aplicarlos en primer plano. Las actualizaciones de la tienda nunca se instalan automáticamente, porque Play requiere una interfaz en primer plano. |
| `notificationPreferences` | [`NotificationPreferences`](#notificationpreferences) | No | `undefined` | Si se configura, el SDK puede publicar un aviso cuando encuentra una actualización. La consulta no descarga ni instala. |
| `respectBatteryOptimization` | `boolean` | No | `true` | Solo Android: `true` establece `requiresBatteryNotLow` en `WorkManager`; `false` quita esa condición. No solicita una exención de optimización de batería. |
| `allowMeteredConnection` | `boolean` | No | `false` | El worker actual elige la restricción de red según `requireWifi`; este campo no la anula. Con `requireWifi: false` puede consultar mediante datos celulares, pero no descarga bundles. |
| `minimumBatteryLevel` | `number`, de 0 a 100 | No | `20` en la configuración nativa | Se acepta, pero los workers actuales no comparan el porcentaje de batería. Android usa `requiresBatteryNotLow` cuando `respectBatteryOptimization` es `true`. |
| `requireWifi` | `boolean` | No | `false` | Android: `true` usa `NetworkType.UNMETERED`; `false`, `NetworkType.CONNECTED`. El programador actual de iOS no aplica este campo. Afecta la consulta, no la descarga. |
| `maxRetries` | `number` | No | `3` | Se acepta, pero los programadores nativos actuales no lo usan. Android aplica su propia política fija de reintentos exponenciales; iOS decide cuándo reprogramar. |
| `retryDelay` | `number`, milisegundos | No | `5_000` (5 s) en la configuración nativa | Se acepta, pero no cambia los reintentos de Android ni la programación de iOS. |
| `taskIdentifier` | `string` | No | Identificador fijo por plataforma | Se acepta, pero no cambia el nombre de la tarea nativa en el SDK actual. |

Para `checkInterval`, puede solicitar `3_600_000` (1 h) si desea consultas más frecuentes, `21_600_000` (6 h) para la mayoría de aplicaciones o `86_400_000` (24 h) para menos frecuencia. El sistema operativo decide cuándo se ejecuta realmente.

En iOS, agregue el identificador fijo `com.aoneahsan.nativeupdate.background` a `BGTaskSchedulerPermittedIdentifiers` del `Info.plist` de la aplicación. Android usa su propio nombre de trabajo fijo.

```xml title="ios/App/App/Info.plist"
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
  <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

## `BackgroundUpdateType` {#backgroundupdatetype}

| Miembro | Valor transmitido | Consulta |
|---|---|---|
| `APP_UPDATE` | `'app_update'` | Llama solo a `getAppUpdateInfo()`. |
| `LIVE_UPDATE` | `'live_update'` | Comprueba si hay una actualización OTA disponible. |
| `BOTH` | `'both'` | Consulta primero App Update y luego Live Update. |

Páselo como arreglo. `[BackgroundUpdateType.BOTH]` equivale a `[BackgroundUpdateType.APP_UPDATE, BackgroundUpdateType.LIVE_UPDATE]`.

## `NotificationPreferences` {#notificationpreferences}

Configura el aviso del sistema después de una consulta. Páselo dentro de `BackgroundUpdateConfig.notificationPreferences` o cámbielo con [`setNotificationPreferences()`](./methods.md#setnotificationpreferences).

```typescript
interface NotificationPreferences {
  title?: string;
  description?: string;
  iconName?: string;
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  showActions?: boolean;
  actionLabels?: {
    updateNow?: string;
    updateLater?: string;
    dismiss?: string;
  };
  channelId?: string;
  channelName?: string;
  priority?: NotificationPriority;
}
```

| Campo | Tipo | Predeterminado | Función |
|---|---|---|---|
| `title` | `string` | `'Update available'` | Título. Tradúzcalo con la capa de idiomas de su aplicación. |
| `description` | `string` | `'A new version is ready.'` | Texto del aviso. |
| `iconName` | `string` | Icono de la plataforma | Solo Android: nombre de un recurso `drawable`, como `'ic_notification'`. iOS usa el icono de la aplicación. |
| `soundEnabled` | `boolean` | `false` | Activa el sonido; está desactivado de forma predeterminada para evitar interrupciones. |
| `vibrationEnabled` | `boolean` | `false` | Activa la vibración solo en Android. |
| `showActions` | `boolean` | `true` | Muestra las acciones de actualizar, posponer y descartar. |
| `actionLabels` | `object` | Etiquetas en inglés | Permite traducir cada acción. Proporcione las tres. |
| `channelId` | `string` | `'native-update'` | ID del canal de Android, creado por el SDK con la primera notificación. |
| `channelName` | `string` | `'App updates'` | Nombre del canal de Android visible en los ajustes del sistema. |
| `priority` | [`NotificationPriority`](#notificationpriority) | `DEFAULT` | Importancia del canal en Android; iOS usa la configuración del sistema. |

## `NotificationPriority` {#notificationpriority}

| Miembro | Valor transmitido | Importancia de Android | Comportamiento |
|---|---|---|---|
| `MIN` | `'min'` | `IMPORTANCE_MIN` | Silenciosa, sin distintivo y oculta en la pantalla de bloqueo. |
| `LOW` | `'low'` | `IMPORTANCE_LOW` | Silenciosa, visible en el panel, sin aviso emergente. |
| `DEFAULT` | `'default'` | `IMPORTANCE_DEFAULT` | Sonido estándar y aviso emergente breve. |
| `HIGH` | `'high'` | `IMPORTANCE_HIGH` | Aviso emergente con sonido y vibración. |
| `MAX` | `'max'` | `IMPORTANCE_HIGH` (límite) | Equivale a `HIGH` en Android; `IMPORTANCE_MAX` dejó de estar disponible desde Android 8. |

iOS no tiene prioridad por canal; usa la configuración general de notificaciones elegida por la persona.

## Configuración recomendada para producción

```typescript
const backgroundUpdate: BackgroundUpdateConfig = {
  enabled: true,
  checkInterval: 21_600_000,                     // 6h target in milliseconds
  updateTypes: [BackgroundUpdateType.BOTH],
  autoInstall: false,                            // native background workers check only
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'YourApp update available',
    soundEnabled: false,
    showActions: true,
    priority: NotificationPriority.DEFAULT,
  },
};
```

---

<div className="nu-author-card">
Configuración comprobada con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-05-11</strong>. Documentación del equipo de Native Update.
</div>
