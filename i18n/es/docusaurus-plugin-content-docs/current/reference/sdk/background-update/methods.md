---
sidebar_position: 2
title: Background Update — Métodos
description: Referencia de los ocho métodos de Background Update para activar tareas, consultar estado, programar, iniciar consultas y gestionar notificaciones.
keywords: [enableBackgroundUpdates, scheduleBackgroundCheck, triggerBackgroundCheck, requestNotificationPermissions, native-update background methods]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — Métodos

Estos son los métodos públicos de Background Update. Las firmas proceden de `src/definitions.ts` del plugin.

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';
import type {
  BackgroundUpdateConfig,
  BackgroundUpdateStatus,
  BackgroundCheckResult,
  NotificationPreferences,
  NotificationPermissionStatus,
} from 'native-update';
```

Todos devuelven `Promise<T>`. Gestione los rechazos y compruebe su estructura antes de leer un código de error: los errores del puente nativo y de la web pueden diferir. Consulte [Security — Códigos de error](../security/error-codes.md).

## `enableBackgroundUpdates(config)` {#enablebackgroundupdates}

```typescript
enableBackgroundUpdates(config: BackgroundUpdateConfig): Promise<void>
```

Registra la tarea en el programador del sistema operativo y conserva `config` entre aperturas. Repetir la llamada con la misma configuración no cambia nada; con otra, reemplaza la programación. Consulte todos los campos de [`BackgroundUpdateConfig`](./config.md). La plataforma nativa puede rechazar una configuración inválida. Las tareas periódicas de `WorkManager` son aproximadas y tienen un intervalo mínimo; esta API no necesita `SCHEDULE_EXACT_ALARM` para intervalos cortos solicitados.

```typescript
await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,
  updateTypes: [BackgroundUpdateType.BOTH],
  requireWifi: true,
});
```

:::tip Identificador de la tarea en iOS
El plugin registra `com.aoneahsan.nativeupdate.background`. Incluya este identificador fijo en `BGTaskSchedulerPermittedIdentifiers` de la aplicación. `taskIdentifier` no lo sustituye.
:::

## `disableBackgroundUpdates()` {#disablebackgroundupdates}

```typescript
disableBackgroundUpdates(): Promise<void>
```

Cancela la tarea registrada. Para reanudarla, llame a `enableBackgroundUpdates(config)` con la configuración completa. Puede usarlo en un control de pausa de los ajustes o durante pruebas automatizadas.

```typescript
await NativeUpdate.disableBackgroundUpdates();
```

## `getBackgroundUpdateStatus()` {#getbackgroundupdatestatus}

```typescript
getBackgroundUpdateStatus(): Promise<BackgroundUpdateStatus>
```

Devuelve datos de la tarea: última ejecución, próxima hora programada, recuentos de aciertos y fallos, y último error. Sirve para una pantalla de diagnóstico.

```typescript
const status = await NativeUpdate.getBackgroundUpdateStatus();
console.log(`Background updates: ${status.enabled ? 'on' : 'off'}`);
console.log(`Last check: ${status.lastCheckTime ? new Date(status.lastCheckTime) : 'never'}`);
console.log(`Failures: ${status.failureCount}`);
```

### `BackgroundUpdateStatus` {#backgroundupdatestatus}

| Campo | Tipo | Significado |
|---|---|---|
| `enabled` | `boolean` | Indica si la tarea está registrada. |
| `lastCheckTime` | `number?` | Marca Unix en milisegundos de la última consulta, con cualquier resultado. |
| `nextCheckTime` | `number?` | Marca Unix en milisegundos de la próxima consulta **programada**; el sistema puede ejecutarla antes o después. |
| `lastUpdateTime` | `number?` | Última consulta que encontró una actualización; no indica que se haya aplicado un bundle. |
| `currentTaskId` | `string?` | ID asignado por el sistema durante una ejecución activa. |
| `isRunning` | `boolean` | `true` mientras se consulta. |
| `checkCount` | `number` | Total de consultas desde la primera activación. |
| `failureCount` | `number` | Total de consultas fallidas. |
| `lastError` | `UpdateError?` | Error más reciente, si existe. |

## `scheduleBackgroundCheck(interval)` {#schedulebackgroundcheck}

```typescript
scheduleBackgroundCheck(interval: number): Promise<void>
```

Cambia el intervalo solicitado sin volver a proporcionar el resto de la configuración. `interval` se expresa en **milisegundos**; el sistema puede ampliarlo. Las implementaciones nativas vuelven a programar la tarea y no requieren una llamada anterior a `enableBackgroundUpdates()`.

```typescript
// Cambiar de seis horas a una hora sin alterar los demás ajustes:
await NativeUpdate.scheduleBackgroundCheck(3_600_000);
```

## `triggerBackgroundCheck()` {#triggerbackgroundcheck}

```typescript
triggerBackgroundCheck(): Promise<BackgroundCheckResult>
```

Solicita una consulta inmediata de disponibilidad. **En Android**, pone una tarea única en la cola de `WorkManager` y la promesa termina antes de finalizar la consulta; revise posteriormente el registro del worker o una notificación. **En iOS**, espera el resultado. No interprete la resolución de la promesa en Android como prueba de una consulta completada. Puede rechazar con `NETWORK_ERROR` o `NOT_CONFIGURED`.

```typescript
await NativeUpdate.triggerBackgroundCheck();
// En Android, esto confirma que el trabajo se puso en cola; el resultado llega después.
```

Para un botón de consulta inmediata en primer plano en ambas plataformas, llame a `checkForUpdate()`.

### `BackgroundCheckResult` {#backgroundcheckresult}

| Campo | Tipo | Significado |
|---|---|---|
| `success` | `boolean` | `true` si la consulta terminó sin error. |
| `updatesFound` | `boolean` | `true` si alguno de los tipos configurados encontró una actualización. |
| `appUpdate` | `AppUpdateInfo?` | Información de la tienda si se incluyó `APP_UPDATE`. |
| `liveUpdate` | `LatestVersion?` | Información OTA si se incluyó `LIVE_UPDATE`. |
| `notificationSent` | `boolean` | `true` si la consulta publicó una notificación. |
| `error` | `UpdateError?` | Error cuando `success` es `false`. |

## `setNotificationPreferences(preferences)` {#setnotificationpreferences}

```typescript
setNotificationPreferences(preferences: NotificationPreferences): Promise<void>
```

Actualiza los avisos sin reiniciar la tarea. Úselo cuando la persona cambie las preferencias en los ajustes. La [referencia de configuración](./config.md#notificationpreferences) describe todos los campos.

```typescript
await NativeUpdate.setNotificationPreferences({
  title: 'Nueva versión disponible',
  soundEnabled: false,
  priority: NotificationPriority.LOW,
});
```

## `getNotificationPermissions()` {#getnotificationpermissions}

```typescript
getNotificationPermissions(): Promise<NotificationPermissionStatus>
```

Consulta el permiso sin mostrar una solicitud al usuario.

```typescript
const perms = await NativeUpdate.getNotificationPermissions();
if (!perms.granted && perms.canRequest) {
  await NativeUpdate.requestNotificationPermissions();
}
```

### `NotificationPermissionStatus` {#notificationpermissionstatus}

| Campo | Tipo | Significado |
|---|---|---|
| `granted` | `boolean` | La persona concedió el permiso. |
| `canRequest` | `boolean` | El sistema permite volver a solicitarlo. Puede ser `false` tras una denegación permanente en Android o al alcanzar el límite en iOS. |
| `shouldShowRationale` | `boolean?` | Solo Android: hubo una denegación sin marcar «No volver a preguntar». Explique el motivo antes de solicitar de nuevo. |

## `requestNotificationPermissions()` {#requestnotificationpermissions}

```typescript
requestNotificationPermissions(): Promise<boolean>
```

Solicita permiso para notificaciones. En Android 13 o posterior abre la hoja de `POST_NOTIFICATIONS`; en versiones anteriores, el permiso se concede al instalar y el método devuelve `true` sin mostrarla. En iOS llama a `UNUserNotificationCenter.requestAuthorization`. Devuelve `true` si se concedió y `false` en caso contrario.

```typescript
const granted = await NativeUpdate.requestNotificationPermissions();
if (!granted) {
  await NativeUpdate.enableBackgroundUpdates({
    ...currentConfig,
    notificationPreferences: undefined,
  });
}
```

:::warning Explique el motivo antes de volver a pedir permiso
Una solicitud repetida justo después de una denegación perjudica la experiencia y puede afectar la revisión de la tienda. Consulte `shouldShowRationale` mediante `getNotificationPermissions()` y explique por qué desea enviar avisos antes de volver a solicitarlo.
:::

---

<div className="nu-author-card">
Referencia de métodos comprobada con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-05-11</strong>. Documentación del equipo de Native Update.
</div>
